"""
Meta Ads データ取得モジュール
キャンペーン・広告セット・広告クリエイティブの
パフォーマンスデータを取得する
"""

import os
from datetime import datetime, timedelta
from facebook_business.api import FacebookAdsApi
from facebook_business.adobjects.adaccount import AdAccount
from facebook_business.adobjects.campaign import Campaign
import pandas as pd


def init_api():
    FacebookAdsApi.init(
        app_id=os.environ["META_APP_ID"],
        app_secret=os.environ["META_APP_SECRET"],
        access_token=os.environ["META_ACCESS_TOKEN"],
    )


def fetch_campaign_insights(days: int = 7) -> pd.DataFrame:
    """キャンペーン単位のインサイトを取得"""
    account = AdAccount(os.environ["META_AD_ACCOUNT_ID"])

    since = (datetime.now() - timedelta(days=days)).strftime("%Y-%m-%d")
    until = datetime.now().strftime("%Y-%m-%d")

    fields = [
        "campaign_id",
        "campaign_name",
        "impressions",
        "clicks",
        "spend",
        "reach",
        "frequency",
        "ctr",
        "cpc",
        "cpp",
        "actions",
        "cost_per_action_type",
        "roas",
    ]

    params = {
        "time_range": {"since": since, "until": until},
        "level": "campaign",
        "time_increment": 1,  # 日次データ
    }

    insights = account.get_insights(fields=fields, params=params)
    rows = [dict(insight) for insight in insights]

    if not rows:
        return pd.DataFrame()

    df = pd.DataFrame(rows)
    df["fetched_at"] = datetime.now().isoformat()
    df["date_range_since"] = since
    df["date_range_until"] = until

    # conversions を展開
    if "actions" in df.columns:
        df["conversions"] = df["actions"].apply(_extract_conversions)
        df.drop(columns=["actions"], inplace=True)

    return df


def fetch_adset_insights(days: int = 7) -> pd.DataFrame:
    """広告セット単位のインサイトを取得"""
    account = AdAccount(os.environ["META_AD_ACCOUNT_ID"])

    since = (datetime.now() - timedelta(days=days)).strftime("%Y-%m-%d")
    until = datetime.now().strftime("%Y-%m-%d")

    fields = [
        "campaign_id",
        "campaign_name",
        "adset_id",
        "adset_name",
        "impressions",
        "clicks",
        "spend",
        "reach",
        "ctr",
        "cpc",
        "actions",
        "targeting",
    ]

    params = {
        "time_range": {"since": since, "until": until},
        "level": "adset",
        "time_increment": 1,
    }

    insights = account.get_insights(fields=fields, params=params)
    rows = [dict(insight) for insight in insights]

    if not rows:
        return pd.DataFrame()

    df = pd.DataFrame(rows)
    df["fetched_at"] = datetime.now().isoformat()

    if "actions" in df.columns:
        df["conversions"] = df["actions"].apply(_extract_conversions)
        df.drop(columns=["actions"], inplace=True)

    return df


def fetch_ad_insights(days: int = 7) -> pd.DataFrame:
    """広告（クリエイティブ）単位のインサイトを取得"""
    account = AdAccount(os.environ["META_AD_ACCOUNT_ID"])

    since = (datetime.now() - timedelta(days=days)).strftime("%Y-%m-%d")
    until = datetime.now().strftime("%Y-%m-%d")

    fields = [
        "campaign_id",
        "campaign_name",
        "adset_id",
        "adset_name",
        "ad_id",
        "ad_name",
        "impressions",
        "clicks",
        "spend",
        "reach",
        "ctr",
        "cpc",
        "actions",
    ]

    params = {
        "time_range": {"since": since, "until": until},
        "level": "ad",
        "time_increment": 1,
    }

    insights = account.get_insights(fields=fields, params=params)
    rows = [dict(insight) for insight in insights]

    if not rows:
        return pd.DataFrame()

    df = pd.DataFrame(rows)
    df["fetched_at"] = datetime.now().isoformat()

    if "actions" in df.columns:
        df["conversions"] = df["actions"].apply(_extract_conversions)
        df.drop(columns=["actions"], inplace=True)

    return df


def _extract_conversions(actions) -> int:
    """actionsフィールドからコンバージョン数を抽出"""
    if not isinstance(actions, list):
        return 0
    for action in actions:
        if action.get("action_type") in ("offsite_conversion", "purchase"):
            return int(action.get("value", 0))
    return 0
