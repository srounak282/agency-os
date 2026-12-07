
from sqlalchemy import (
    Column,
    Integer,
    String,
    Boolean,
    DateTime,
    ForeignKey,
    Text,
    Float,
)
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship

from database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(150), nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    role = Column(String(50), default="admin", nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    clients = relationship("Client", back_populates="owner")
    content_posts = relationship(
        "ContentPost",
        back_populates="owner",
        cascade="all, delete-orphan"
    )


class Client(Base):
    __tablename__ = "clients"

    id = Column(Integer, primary_key=True, index=True)
    business_name = Column(String(200), nullable=False)
    industry = Column(String(100))
    website = Column(String(255))
    contact_email = Column(String(255))
    description = Column(Text)
    owner_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    owner = relationship("User", back_populates="clients")
    campaigns = relationship(
        "Campaign",
        back_populates="client",
        cascade="all, delete-orphan"
    )


class Campaign(Base):
    __tablename__ = "campaigns"

    id = Column(Integer, primary_key=True, index=True)
    campaign_name = Column(String(200), nullable=False)
    platform = Column(String(50), nullable=False)
    status = Column(String(50), default="draft", nullable=False)
    objective = Column(Text)
    budget = Column(Float, default=0.0)
    start_date = Column(DateTime(timezone=True))
    end_date = Column(DateTime(timezone=True))
    client_id = Column(Integer, ForeignKey("clients.id"), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    client = relationship("Client", back_populates="campaigns")


class ContentPost(Base):
    __tablename__ = "content_posts"

    id = Column(Integer, primary_key=True, index=True)

    title = Column(String(200), nullable=False)
    platform = Column(String(50), nullable=False)
    content_type = Column(String(50), default="post", nullable=False)

    topic = Column(Text)
    caption = Column(Text)
    hashtags = Column(Text)

    status = Column(String(50), default="draft", nullable=False)
    generated_by_ai = Column(Boolean, default=True, nullable=False)

    scheduled_at = Column(DateTime(timezone=True))

    # Instagram scheduling and publishing fields
    image_url = Column(Text)
    instagram_media_id = Column(String(255))
    published_at = Column(DateTime(timezone=True))
    publish_error = Column(Text)

    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    campaign_id = Column(
        Integer,
        ForeignKey("campaigns.id"),
        nullable=True
    )

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(
        DateTime(timezone=True),
        onupdate=func.now()
    )

    owner = relationship("User", back_populates="content_posts")
