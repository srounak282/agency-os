
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from database import get_db
from models import Client, User
from routes.auth import get_current_user

router = APIRouter(
    prefix="/api/clients",
    tags=["Clients"]
)


class ClientCreate(BaseModel):
    business_name: str = Field(min_length=2, max_length=200)
    industry: Optional[str] = None
    website: Optional[str] = None
    contact_email: Optional[str] = None
    description: Optional[str] = None


class ClientResponse(BaseModel):
    id: int
    business_name: str
    industry: Optional[str]
    website: Optional[str]
    contact_email: Optional[str]
    description: Optional[str]
    owner_id: int

    model_config = {"from_attributes": True}


@router.post("/", response_model=ClientResponse, status_code=201)
def create_client(
    client_data: ClientCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    client = Client(
        **client_data.model_dump(),
        owner_id=current_user.id
    )

    db.add(client)
    db.commit()
    db.refresh(client)

    return client


@router.get("/", response_model=list[ClientResponse])
def get_clients(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return db.query(Client).filter(
        Client.owner_id == current_user.id
    ).order_by(Client.id.desc()).all()


@router.get("/{client_id}", response_model=ClientResponse)
def get_client(
    client_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    client = db.query(Client).filter(
        Client.id == client_id,
        Client.owner_id == current_user.id
    ).first()

    if not client:
        raise HTTPException(
            status_code=404,
            detail="Client not found"
        )

    return client


@router.delete("/{client_id}")
def delete_client(
    client_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    client = db.query(Client).filter(
        Client.id == client_id,
        Client.owner_id == current_user.id
    ).first()

    if not client:
        raise HTTPException(
            status_code=404,
            detail="Client not found"
        )

    db.delete(client)
    db.commit()

    return {
        "message": "Client deleted successfully",
        "client_id": client_id
    }
