
from datetime import datetime
from typing import Optional, Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field, model_validator
from sqlalchemy.orm import Session

from database import get_db
from models import Campaign, Client, User
from routes.auth import get_current_user


router = APIRouter(
    prefix="/api/campaigns",
    tags=["Campaigns"]
)


CampaignStatus = Literal["draft", "active", "paused", "completed"]


class CampaignCreate(BaseModel):
    campaign_name: str = Field(min_length=2, max_length=200)
    platform: str = Field(min_length=2, max_length=50)
    objective: Optional[str] = None
    budget: float = Field(default=0, ge=0)
    client_id: int
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None

    @model_validator(mode="after")
    def validate_dates(self):
        if (
            self.start_date
            and self.end_date
            and self.end_date < self.start_date
        ):
            raise ValueError("End date cannot be before start date")
        return self


class CampaignUpdate(BaseModel):
    campaign_name: Optional[str] = Field(
        default=None, min_length=2, max_length=200
    )
    platform: Optional[str] = Field(
        default=None, min_length=2, max_length=50
    )
    objective: Optional[str] = None
    budget: Optional[float] = Field(default=None, ge=0)
    client_id: Optional[int] = None
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    status: Optional[CampaignStatus] = None

    @model_validator(mode="after")
    def validate_dates(self):
        if (
            self.start_date
            and self.end_date
            and self.end_date < self.start_date
        ):
            raise ValueError("End date cannot be before start date")
        return self


class CampaignResponse(BaseModel):
    id: int
    campaign_name: str
    platform: str
    status: str
    objective: Optional[str]
    budget: float
    client_id: int
    created_at: datetime

    model_config = {"from_attributes": True}


def get_owned_campaign(
    campaign_id: int,
    db: Session,
    current_user: User
):
    campaign = db.query(Campaign).join(Client).filter(
        Campaign.id == campaign_id,
        Client.owner_id == current_user.id
    ).first()

    if not campaign:
        raise HTTPException(
            status_code=404,
            detail="Campaign not found"
        )

    return campaign


@router.post("/", response_model=CampaignResponse, status_code=201)
def create_campaign(
    campaign_data: CampaignCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    client = db.query(Client).filter(
        Client.id == campaign_data.client_id,
        Client.owner_id == current_user.id
    ).first()

    if not client:
        raise HTTPException(
            status_code=404,
            detail="Client not found"
        )

    campaign = Campaign(**campaign_data.model_dump())

    db.add(campaign)
    db.commit()
    db.refresh(campaign)

    return campaign


@router.get("/", response_model=list[CampaignResponse])
def get_campaigns(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return db.query(Campaign).join(Client).filter(
        Client.owner_id == current_user.id
    ).order_by(Campaign.id.desc()).all()


@router.get("/{campaign_id}", response_model=CampaignResponse)
def get_campaign(
    campaign_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return get_owned_campaign(campaign_id, db, current_user)


@router.put("/{campaign_id}", response_model=CampaignResponse)
def update_campaign(
    campaign_id: int,
    campaign_data: CampaignUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    campaign = get_owned_campaign(campaign_id, db, current_user)

    update_data = campaign_data.model_dump(exclude_unset=True)

    if "client_id" in update_data:
        client = db.query(Client).filter(
            Client.id == update_data["client_id"],
            Client.owner_id == current_user.id
        ).first()

        if not client:
            raise HTTPException(
                status_code=404,
                detail="Client not found"
            )

    new_start_date = update_data.get(
        "start_date", campaign.start_date
    )
    new_end_date = update_data.get(
        "end_date", campaign.end_date
    )

    if (
        new_start_date
        and new_end_date
        and new_end_date < new_start_date
    ):
        raise HTTPException(
            status_code=400,
            detail="End date cannot be before start date"
        )

    for field, value in update_data.items():
        setattr(campaign, field, value)

    db.commit()
    db.refresh(campaign)

    return campaign


@router.patch("/{campaign_id}/status", response_model=CampaignResponse)
def update_campaign_status(
    campaign_id: int,
    status: CampaignStatus,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    campaign = get_owned_campaign(campaign_id, db, current_user)

    campaign.status = status

    db.commit()
    db.refresh(campaign)

    return campaign


@router.delete("/{campaign_id}")
def delete_campaign(
    campaign_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    campaign = get_owned_campaign(campaign_id, db, current_user)

    db.delete(campaign)
    db.commit()

    return {
        "message": "Campaign deleted successfully",
        "campaign_id": campaign_id
    }
