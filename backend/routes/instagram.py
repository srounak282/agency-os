import asyncio
import os
from io import BytesIO
from pathlib import Path
from uuid import uuid4

import httpx
from dotenv import load_dotenv
from fastapi import APIRouter, File, HTTPException, UploadFile
from PIL import Image, ImageOps, UnidentifiedImageError
from pydantic import BaseModel, Field, HttpUrl

load_dotenv()

router = APIRouter(
    prefix="/api/instagram",
    tags=["Instagram"]
)

GRAPH_API_URL = "https://graph.facebook.com/v27.0"
UPLOAD_DIR = Path(__file__).resolve().parents[1] / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
MAX_IMAGE_SIZE = 10 * 1024 * 1024
ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/png", "image/webp"}
Image.MAX_IMAGE_PIXELS = 40_000_000


class InstagramImagePost(BaseModel):
    image_url: HttpUrl
    caption: str = Field(max_length=2200)


def get_instagram_credentials():
    access_token = os.getenv("INSTAGRAM_ACCESS_TOKEN")
    account_id = os.getenv("INSTAGRAM_ACCOUNT_ID")

    if not access_token or not account_id:
        raise HTTPException(
            status_code=500,
            detail="Instagram credentials are missing."
        )

    return access_token, account_id


def handle_meta_error(data, default_message):
    error = data.get("error", {})

    return {
        "message": error.get("message", default_message),
        "meta_error_code": error.get("code"),
        "meta_error_subcode": error.get("error_subcode")
    }


@router.post("/upload-image")
async def upload_instagram_image(file: UploadFile = File(...)):
    public_base_url = os.getenv("PUBLIC_BASE_URL", "").rstrip("/")

    if not public_base_url.startswith("https://"):
        raise HTTPException(
            status_code=500,
            detail=(
                "PUBLIC_BASE_URL is not configured. Set it to your active "
                "public HTTPS tunnel URL so Instagram can access uploaded images."
            )
        )

    if file.content_type not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(
            status_code=415,
            detail="Choose a JPG, PNG, or WEBP image."
        )

    raw_image = await file.read(MAX_IMAGE_SIZE + 1)
    await file.close()

    if len(raw_image) > MAX_IMAGE_SIZE:
        raise HTTPException(
            status_code=413,
            detail="Image is too large. Maximum upload size is 10 MB."
        )

    try:
        with Image.open(BytesIO(raw_image)) as source_image:
            source_image.verify()

        with Image.open(BytesIO(raw_image)) as source_image:
            image = ImageOps.exif_transpose(source_image)
            if image.width * image.height > 40_000_000:
                raise HTTPException(
                    status_code=413,
                    detail="Image dimensions are too large."
                )

            image.thumbnail((2000, 2000), Image.Resampling.LANCZOS)
            if image.mode in ("RGBA", "LA"):
                background = Image.new("RGB", image.size, (255, 255, 255))
                alpha = image.getchannel("A")
                background.paste(image.convert("RGB"), mask=alpha)
                image = background
            else:
                image = image.convert("RGB")

            filename = f"{uuid4().hex}.jpg"
            destination = UPLOAD_DIR / filename
            image.save(destination, format="JPEG", quality=90, optimize=True)

    except HTTPException:
        raise
    except (UnidentifiedImageError, OSError, Image.DecompressionBombError):
        raise HTTPException(
            status_code=400,
            detail="The uploaded file is not a valid supported image."
        )

    return {
        "status": "uploaded",
        "message": "Image uploaded and converted for Instagram successfully.",
        "filename": filename,
        "image_url": f"{public_base_url}/uploads/{filename}"
    }


@router.get("/account")
async def verify_meta_token():
    access_token, _ = get_instagram_credentials()

    try:
        async with httpx.AsyncClient(timeout=20.0) as client:
            response = await client.get(
                f"{GRAPH_API_URL}/me",
                params={
                    "fields": "id,name",
                    "access_token": access_token
                }
            )

        data = response.json()

        if response.is_error or "error" in data:
            raise HTTPException(
                status_code=502,
                detail=handle_meta_error(
                    data, "Meta token verification failed."
                )
            )

        return {
            "status": "connected",
            "message": "Meta access token verified successfully.",
            "meta_user_id": data.get("id"),
            "name": data.get("name")
        }

    except httpx.TimeoutException:
        raise HTTPException(
            status_code=504,
            detail="Meta API request timed out."
        )
    except httpx.RequestError:
        raise HTTPException(
            status_code=503,
            detail="Could not connect to Meta Graph API."
        )


@router.get("/profile")
async def get_instagram_profile():
    access_token, account_id = get_instagram_credentials()

    try:
        async with httpx.AsyncClient(timeout=20.0) as client:
            response = await client.get(
                f"{GRAPH_API_URL}/{account_id}",
                params={
                    "fields": "id,username,media_count",
                    "access_token": access_token
                }
            )

        data = response.json()

        if response.is_error or "error" in data:
            raise HTTPException(
                status_code=502,
                detail=handle_meta_error(
                    data, "Could not retrieve Instagram profile."
                )
            )

        return {
            "status": "success",
            "message": "Instagram profile retrieved successfully.",
            "instagram_account": {
                "id": data.get("id"),
                "username": data.get("username"),
                "media_count": data.get("media_count")
            }
        }

    except httpx.TimeoutException:
        raise HTTPException(
            status_code=504,
            detail="Instagram API request timed out."
        )
    except httpx.RequestError:
        raise HTTPException(
            status_code=503,
            detail="Could not connect to Instagram API."
        )


@router.post("/publish-image")
async def publish_instagram_image(post: InstagramImagePost):
    access_token, account_id = get_instagram_credentials()

    image_url = str(post.image_url)

    try:
        async with httpx.AsyncClient(timeout=30.0) as client:

            # Step 1: Create the Instagram media container
            container_response = await client.post(
                f"{GRAPH_API_URL}/{account_id}/media",
                data={
                    "image_url": image_url,
                    "caption": post.caption,
                    "access_token": access_token
                }
            )

            container_data = container_response.json()

            if container_response.is_error or "error" in container_data:
                raise HTTPException(
                    status_code=502,
                    detail=handle_meta_error(
                        container_data,
                        "Instagram media container creation failed."
                    )
                )

            creation_id = container_data.get("id")

            if not creation_id:
                raise HTTPException(
                    status_code=502,
                    detail="Meta did not return a media container ID."
                )

            # Step 2: Wait until Meta finishes processing the image
            status_data = {}

            for attempt in range(10):
                await asyncio.sleep(2)

                status_response = await client.get(
                    f"{GRAPH_API_URL}/{creation_id}",
                    params={
                        "fields": "status_code,status",
                        "access_token": access_token
                    }
                )

                status_data = status_response.json()

                if status_response.is_error or "error" in status_data:
                    raise HTTPException(
                        status_code=502,
                        detail=handle_meta_error(
                            status_data,
                            "Could not check Instagram media status."
                        )
                    )

                status_code = status_data.get("status_code")

                if status_code == "FINISHED":
                    break

                if status_code == "ERROR":
                    raise HTTPException(
                        status_code=502,
                        detail={
                            "message": "Instagram could not process the image.",
                            "meta_status": status_data.get("status")
                        }
                    )

            else:
                raise HTTPException(
                    status_code=504,
                    detail="Instagram image processing timed out. No post was published."
                )

            # Step 3: Publish the finished media container
            publish_response = await client.post(
                f"{GRAPH_API_URL}/{account_id}/media_publish",
                data={
                    "creation_id": creation_id,
                    "access_token": access_token
                }
            )

            publish_data = publish_response.json()

            if publish_response.is_error or "error" in publish_data:
                raise HTTPException(
                    status_code=502,
                    detail=handle_meta_error(
                        publish_data,
                        "Instagram publishing failed."
                    )
                )

            return {
                "status": "published",
                "message": "Image successfully published to Instagram.",
                "instagram_username": "agencyos.digital",
                "instagram_media_id": publish_data.get("id")
            }

    except httpx.TimeoutException:
        raise HTTPException(
            status_code=504,
            detail="Instagram API request timed out."
        )
    except httpx.RequestError:
        raise HTTPException(
            status_code=503,
            detail="Could not connect to Instagram API."
        )
