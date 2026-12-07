
import logging
from zoneinfo import ZoneInfo

from apscheduler.schedulers.background import BackgroundScheduler

from services.instagram_scheduler import publish_due_posts

logger = logging.getLogger(__name__)

IST = ZoneInfo("Asia/Kolkata")

scheduler = BackgroundScheduler(timezone=IST)


def start_scheduler():
    if scheduler.running:
        return

    scheduler.add_job(
        publish_due_posts,
        trigger="interval",
        seconds=30,
        id="instagram_scheduled_publishing",
        max_instances=1,
        coalesce=True,
        replace_existing=True,
    )

    scheduler.start()

    logger.info("AgencyOS scheduler started. Timezone: Asia/Kolkata")


def stop_scheduler():
    if scheduler.running:
        scheduler.shutdown(wait=False)
        logger.info("AgencyOS scheduler stopped.")
