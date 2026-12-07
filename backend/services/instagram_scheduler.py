
import asyncio
import logging
from datetime import datetime, timezone
from zoneinfo import ZoneInfo

import httpx
from sqlalchemy.orm import Session

from database import SessionLocal
from models import ContentPost
from routes.instagram import (
    GRAPH_API_URL,
    get_instagram_credentials,
)

logger = logging.getLogger(__name__)

IST = ZoneInfo("Asia/Kolkata")


async def publish_scheduled_image(image_url: str, caption: str) -> str:
    access_token, account_id = get_instagram_credentials()

    async with httpx.AsyncClient(timeout=45.0) as client:

        # Create Instagram media container
        response = await client.post(
            f"{GRAPH_API_URL}/{account_id}/media",
            data={
                "image_url": image_url,
                "caption": caption,
                "access_token": access_token,
            },
        )

        data = response.json()

        if response.is_error or "error" in data:
            raise RuntimeError(
                data.get("error", {}).get(
                    "message",
                    "Instagram container creation failed."
                )
            )

        creation_id = data.get("id")

        if not creation_id:
            raise RuntimeError(
                "Instagram did not return a container ID."
            )

        # Wait until Instagram finishes processing the image
        for _ in range(15):
            await asyncio.sleep(2)

            status_response = await client.get(
                f"{GRAPH_API_URL}/{creation_id}",
                params={
                    "fields": "status_code,status",
                    "access_token": access_token,
                },
            )

            status_data = status_response.json()

            if status_response.is_error or "error" in status_data:
                raise RuntimeError(
                    status_data.get("error", {}).get(
                        "message",
                        "Could not check Instagram image status."
                    )
                )

            status = status_data.get("status_code")

            if status == "FINISHED":
                break

            if status == "ERROR":
                raise RuntimeError(
                    "Instagram could not process the image."
                )
        else:
            raise RuntimeError(
                "Instagram image processing timed out."
            )

        # Publish the processed image
        publish_response = await client.post(
            f"{GRAPH_API_URL}/{account_id}/media_publish",
            data={
                "creation_id": creation_id,
                "access_token": access_token,
            },
        )

        publish_data = publish_response.json()

        if publish_response.is_error or "error" in publish_data:
            raise RuntimeError(
                publish_data.get("error", {}).get(
                    "message",
                    "Instagram publishing failed."
                )
            )

        media_id = publish_data.get("id")

        if not media_id:
            raise RuntimeError(
                "Instagram did not return a media ID."
            )

        return media_id


def publish_due_posts():
    db: Session = SessionLocal()

    try:
        while True:

            # IMPORTANT: Keep the current time timezone-aware.
            # Database scheduled_at is also timezone-aware.
            now = datetime.now(timezone.utc)

            post = (
                db.query(ContentPost)
                .filter(
                    ContentPost.status == "scheduled",
                    ContentPost.platform.ilike("instagram"),
                    ContentPost.scheduled_at.isnot(None),
                    ContentPost.scheduled_at <= now,
                )
                .order_by(ContentPost.scheduled_at.asc())
                .with_for_update(skip_locked=True)
                .first()
            )

            if not post:
                logger.info(
                    "Instagram scheduler checked at %s. "
                    "No due posts found.",
                    now.isoformat(),
                )
                break

            post_id = post.id

            if not post.image_url:
                post.status = "failed"
                post.publish_error = "No image URL was provided."
                db.commit()

                logger.error(
                    "Instagram post %s failed: missing image URL.",
                    post_id,
                )
                continue

            # Claim the post before making the external API request.
            post.status = "publishing"
            post.publish_error = None
            db.commit()

            logger.info(
                "Starting automatic Instagram publishing for post %s.",
                post_id,
            )

            try:
                media_id = asyncio.run(
                    publish_scheduled_image(
                        post.image_url,
                        post.caption or "",
                    )
                )

                post = (
                    db.query(ContentPost)
                    .filter(ContentPost.id == post_id)
                    .first()
                )

                if post:
                    post.status = "published"
                    post.instagram_media_id = media_id
                    post.published_at = datetime.now(timezone.utc)
                    post.publish_error = None
                    db.commit()

                logger.info(
                    "Instagram post %s published successfully. Media ID: %s",
                    post_id,
                    media_id,
                )

            except Exception as error:
                db.rollback()

                post = (
                    db.query(ContentPost)
                    .filter(ContentPost.id == post_id)
                    .first()
                )

                if post and post.status == "publishing":
                    post.status = "failed"
                    post.publish_error = str(error)[:2000]
                    db.commit()

                logger.exception(
                    "Instagram post %s failed during automatic publishing.",
                    post_id,
                )

    except Exception:
        db.rollback()
        logger.exception(
            "Instagram scheduled publishing check failed."
        )

    finally:
        db.close()
