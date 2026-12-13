from pydantic import BaseModel, EmailStr, Field, field_validator
from app.modules.authenticity.schemas import AuthenticitySummary


class RateCardItem(BaseModel):
    """One deliverable/package line item inside a creator's commercial rate card."""

    id: str | None = None
    platform: str = "Instagram"
    deliverable: str = Field(..., min_length=1, max_length=120)
    price: float = Field(..., ge=0)
    turnaround_days: int | None = Field(default=None, ge=0, le=365)
    notes: str | None = Field(default=None, max_length=400)


class RateCard(BaseModel):
    """Creator's saved commercial rate card and additional usage/service charges."""

    currency: str = Field(default="INR", min_length=1, max_length=10)
    items: list[RateCardItem] = Field(default_factory=list)
    usage_rights_charge: str | None = Field(default=None, max_length=200)
    exclusivity_charge: str | None = Field(default=None, max_length=200)
    rush_fee: str | None = Field(default=None, max_length=200)
    included_revisions: int | None = Field(default=None, ge=0, le=50)
    payment_terms: str | None = Field(default=None, max_length=300)
    additional_notes: str | None = Field(default=None, max_length=1000)


def parse_rate_card(raw: dict | RateCard | None) -> RateCard | None:
    """Safely coerce stored JSON into a RateCard model without raising on legacy rows."""
    if raw is None:
        return None
    if isinstance(raw, RateCard):
        return raw
    if not isinstance(raw, dict):
        return None
    try:
        return RateCard.model_validate(raw)
    except Exception:
        return None


class UserResponse(BaseModel):
    id: int
    email: EmailStr
    role: str

    class Config:
        from_attributes = True

class CreatorProfileCreate(BaseModel):
    full_name: str
    location: str
    primary_platform: str
    category: str
    instagram_username: str | None = None
    instagram_profile_link: str | None = None
    youtube_username: str | None = None
    youtube_profile_link: str | None = None
    bio: str | None = None
    rate_card: RateCard | None = None

class CreatorProfileResponse(BaseModel):
    id: int
    user_id: int
    full_name: str
    location: str
    primary_platform: str
    category: str
    instagram_username: str | None
    instagram_profile_link: str | None
    youtube_username: str | None
    youtube_profile_link: str | None
    bio: str | None
    rate_card: RateCard | None = None

    @field_validator("rate_card", mode="before")
    @classmethod
    def _coerce_rate_card(cls, value):
        return parse_rate_card(value)

    class Config:
        from_attributes = True

class BrandProfileCreate(BaseModel):
    brand_name: str
    industry: str
    description: str | None = None
    website: str | None = None
    logo_url: str | None = None
    campaign_goal: str = "Awareness"
    budget_range: str = "Mid"
    target_location: str | None = None
    target_languages: str | None = None  # JSON string
    platform_preferences: str | None = None  # JSON string

class BrandProfileResponse(BaseModel):
    id: int
    user_id: int
    brand_name: str
    industry: str
    description: str | None
    website: str | None
    logo_url: str | None
    campaign_goal: str
    budget_range: str
    target_location: str | None
    target_languages: str | None
    platform_preferences: str | None

    class Config:
        from_attributes = True

from datetime import datetime

class SavedCreatorResponse(BaseModel):
    id: int
    brand_id: int
    creator_id: int
    fit_level: str
    score_reasoning: str | None
    saved_at: datetime
    
    # We will include basic creator info for the dashboard
    creator_name: str | None = None
    creator_category: str | None = None
    creator_platform: str | None = None
    authenticity: AuthenticitySummary | None = None

    class Config:
        from_attributes = True
