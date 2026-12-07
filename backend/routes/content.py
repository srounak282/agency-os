
import logging
from datetime import datetime, timezone
from typing import Optional, Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field, HttpUrl
from sqlalchemy.orm import Session

from database import get_db
from models import ContentPost, User
from routes.auth import get_current_user
from services.gemini_service import generate_social_content


logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/content",
    tags=["Content Studio"]
)


ContentStatus = Literal["draft", "scheduled", "published", "failed", "publishing"]
ContentType = Literal["post", "reel", "story", "carousel", "video"]


class ContentCreate(BaseModel):
    title: str = Field(min_length=2, max_length=200)
    platform: str = Field(min_length=2, max_length=50)
    content_type: ContentType = "post"
    topic: Optional[str] = None
    caption: Optional[str] = None
    hashtags: Optional[str] = None
    campaign_id: Optional[int] = None
    scheduled_at: Optional[datetime] = None


class ContentUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=2, max_length=200)
    platform: Optional[str] = Field(default=None, min_length=2, max_length=50)
    content_type: Optional[ContentType] = None
    topic: Optional[str] = None
    caption: Optional[str] = None
    hashtags: Optional[str] = None
    status: Optional[ContentStatus] = None
    campaign_id: Optional[int] = None
    scheduled_at: Optional[datetime] = None


class ScheduleInstagramRequest(BaseModel):
    image_url: HttpUrl
    caption: str = Field(max_length=2200)
    scheduled_at: datetime


class GenerateContentRequest(BaseModel):
    topic: str = Field(min_length=3, max_length=500)
    platform: str = Field(min_length=2, max_length=50)
    content_type: ContentType = "post"
    tone: str = Field(default="professional", max_length=100)
    target_audience: str = Field(
        default="general audience",
        max_length=200
    )


class GenerateContentResponse(BaseModel):
    generated_content: str
    platform: str
    content_type: str


class ContentResponse(BaseModel):
    id: int
    title: str
    platform: str
    content_type: str
    topic: Optional[str]
    caption: Optional[str]
    hashtags: Optional[str]
    status: str
    generated_by_ai: bool
    campaign_id: Optional[int]

    scheduled_at: Optional[datetime] = None
    image_url: Optional[str] = None
    instagram_media_id: Optional[str] = None
    published_at: Optional[datetime] = None
    publish_error: Optional[str] = None
    created_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


def get_owned_content(
    content_id: int,
    db: Session,
    current_user: User
):
    content = db.query(ContentPost).filter(
        ContentPost.id == content_id,
        ContentPost.user_id == current_user.id
    ).first()

    if not content:
        raise HTTPException(
            status_code=404,
            detail="Content not found"
        )

    return content


def generate_content_text(request: GenerateContentRequest) -> str:
    return generate_social_content(
        topic=request.topic,
        platform=request.platform,
        content_type=request.content_type,
        tone=request.tone,
        target_audience=request.target_audience
    )


@router.post(
    "/generate",
    response_model=GenerateContentResponse
)
def generate_content(
    request: GenerateContentRequest,
    current_user: User = Depends(get_current_user)
):
    try:
        generated_text = generate_content_text(request)

        return {
            "generated_content": generated_text,
            "platform": request.platform,
            "content_type": request.content_type
        }

    except Exception as error:
        logger.exception("Gemini content generation failed")

        raise HTTPException(
            status_code=502,
            detail="AI content generation failed. Check backend logs."
        ) from error


@router.post(
    "/generate-and-save",
    response_model=ContentResponse,
    status_code=201
)
def generate_and_save_content(
    request: GenerateContentRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        generated_text = generate_content_text(request)

    except Exception as error:
        logger.exception("Gemini content generation failed")

        raise HTTPException(
            status_code=502,
            detail="AI content generation failed. Check backend logs."
        ) from error

    try:
        content = ContentPost(
            title=request.topic[:200],
            platform=request.platform,
            content_type=request.content_type,
            topic=request.topic,
            caption=generated_text,
            hashtags=None,
            status="draft",
            generated_by_ai=True,
            user_id=current_user.id
        )

        db.add(content)
        db.commit()
        db.refresh(content)

        return content

    except Exception as error:
        db.rollback()

        logger.exception("Failed to save generated content")

        raise HTTPException(
            status_code=500,
            detail="Generated content could not be saved to the database."
        ) from error


@router.post(
    "/",
    response_model=ContentResponse,
    status_code=201
)
def create_content(
    content_data: ContentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    content = ContentPost(
        **content_data.model_dump(),
        user_id=current_user.id,
        status="scheduled" if content_data.scheduled_at else "draft",
        generated_by_ai=False
    )

    db.add(content)
    db.commit()
    db.refresh(content)

    return content


@router.get(
    "/",
    response_model=list[ContentResponse]
)
def get_contents(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return db.query(ContentPost).filter(
        ContentPost.user_id == current_user.id
    ).order_by(ContentPost.id.desc()).all()


@router.get(
    "/{content_id}",
    response_model=ContentResponse
)
def get_content(
    content_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return get_owned_content(content_id, db, current_user)


@router.post(
    "/{content_id}/schedule-instagram",
    response_model=ContentResponse
)
def schedule_instagram_post(
    content_id: int,
    request: ScheduleInstagramRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    content = get_owned_content(content_id, db, current_user)

    if content.platform.lower() != "instagram":
        raise HTTPException(
            status_code=400,
            detail="This content must use Instagram as its platform."
        )

    if content.status in ("published", "publishing"):
        raise HTTPException(
            status_code=409,
            detail="This post is already published or currently publishing."
        )

    if request.scheduled_at.tzinfo is None:
        raise HTTPException(
            status_code=400,
            detail="Please provide a timezone-aware scheduled date and time."
        )

    scheduled_time = request.scheduled_at.astimezone(timezone.utc)

    if scheduled_time <= datetime.now(timezone.utc):
        raise HTTPException(
            status_code=400,
            detail="Please choose a future date and time."
        )

    content.image_url = str(request.image_url)
    content.caption = request.caption
    content.scheduled_at = scheduled_time
    content.status = "scheduled"

    # Clear previous publishing results when scheduling again.
    content.instagram_media_id = None
    content.published_at = None
    content.publish_error = None

    try:
        db.commit()
        db.refresh(content)
        return content

    except Exception as error:
        db.rollback()
        logger.exception("Failed to schedule Instagram post %s", content_id)

        raise HTTPException(
            status_code=500,
            detail="Could not schedule the Instagram post."
        ) from error


@router.put(
    "/{content_id}",
    response_model=ContentResponse
)
def update_content(
    content_id: int,
    content_data: ContentUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    content = get_owned_content(content_id, db, current_user)

    update_data = content_data.model_dump(exclude_unset=True)

    for field, value in update_data.items():
        setattr(content, field, value)

    db.commit()
    db.refresh(content)

    return content


@router.delete("/{content_id}")
def delete_content(
    content_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    content = get_owned_content(content_id, db, current_user)

    db.delete(content)
    db.commit()

    return {
        "message": "Content deleted successfully",
        "content_id": content_id
    }
