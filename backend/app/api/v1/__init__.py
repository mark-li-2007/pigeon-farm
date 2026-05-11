from fastapi import APIRouter
from app.api.v1.endpoints import auth, farm, pigeons, breeding, daily, business, dashboard, export

router = APIRouter()

router.include_router(auth.router, prefix="")
router.include_router(farm.router, prefix="")
router.include_router(pigeons.router, prefix="")
router.include_router(breeding.router, prefix="")
router.include_router(daily.router, prefix="")
router.include_router(business.router, prefix="")
router.include_router(dashboard.router, prefix="")
router.include_router(export.router, prefix="")
