"""
レポート生成モジュール
BigQueryからデータを集計してサマリーを生成する
"""

import os
import pandas as pd
from google.cloud import bigquery
from datetime import datetime


def get_summary(days: int = 7) -> dict:
    """過去N日間のパフォーマンスサマリーを取得"""
    client = bigquery.Client(project=os.environ["GCP_PROJECT_ID"])
    dataset = os.environ.get("BQ_DATASET", "meta_ads")

    query = f"""
    SELECT
        campaign_name,
        SUM(CAST(impressions AS INT64)) AS impressions,
        SUM(CAST(clicks AS INT64)) AS clicks,
        SUM(CAST(spend AS FLOAT64)) AS spend,
        SUM(CAST(conversions AS INT64)) AS conversions,
        SAFE_DIVIDE(SUM(CAST(clicks AS INT64)), SUM(CAST(impressions AS INT64))) * 100 AS ctr,
        SAFE_DIVIDE(SUM(CAST(spend AS FLOAT64)), SUM(CAST(clicks AS INT64))) AS cpc,
        SAFE_DIVIDE(SUM(CAST(spend AS FLOAT64)), SUM(CAST(conversions AS INT64))) AS cpa
    FROM `{os.environ['GCP_PROJECT_ID']}.{dataset}.campaign_insights`
    WHERE DATE(fetched_at) >= DATE_SUB(CURRENT_DATE(), INTERVAL {days} DAY)
    GROUP BY campaign_name
    ORDER BY spend DESC
    """

    df = client.query(query).to_dataframe()
    return df.to_dict(orient="records")


def get_adset_summary(days: int = 7) -> list[dict]:
    """広告セット単位のサマリー"""
    client = bigquery.Client(project=os.environ["GCP_PROJECT_ID"])
    dataset = os.environ.get("BQ_DATASET", "meta_ads")

    query = f"""
    SELECT
        campaign_name,
        adset_name,
        SUM(CAST(impressions AS INT64)) AS impressions,
        SUM(CAST(clicks AS INT64)) AS clicks,
        SUM(CAST(spend AS FLOAT64)) AS spend,
        SUM(CAST(conversions AS INT64)) AS conversions,
        SAFE_DIVIDE(SUM(CAST(spend AS FLOAT64)), SUM(CAST(conversions AS INT64))) AS cpa,
        SAFE_DIVIDE(SUM(CAST(clicks AS INT64)), SUM(CAST(impressions AS INT64))) * 100 AS ctr
    FROM `{os.environ['GCP_PROJECT_ID']}.{dataset}.adset_insights`
    WHERE DATE(fetched_at) >= DATE_SUB(CURRENT_DATE(), INTERVAL {days} DAY)
    GROUP BY campaign_name, adset_name
    ORDER BY spend DESC
    """

    df = client.query(query).to_dataframe()
    return df.to_dict(orient="records")


def format_report(summary: list[dict]) -> str:
    """サマリーを読みやすいテキストに変換"""
    lines = [f"=== Meta広告 パフォーマンスレポート ({datetime.now().strftime('%Y-%m-%d')}) ===\n"]

    for row in summary:
        lines.append(f"【{row.get('campaign_name', 'N/A')}】")
        lines.append(f"  インプレッション: {int(row.get('impressions', 0)):,}")
        lines.append(f"  クリック数: {int(row.get('clicks', 0)):,}")
        lines.append(f"  消化金額: ¥{float(row.get('spend', 0)):,.0f}")
        lines.append(f"  コンバージョン: {int(row.get('conversions', 0)):,}")
        lines.append(f"  CTR: {float(row.get('ctr', 0)):.2f}%")
        lines.append(f"  CPC: ¥{float(row.get('cpc', 0)):,.0f}")
        cpa = row.get('cpa')
        lines.append(f"  CPA: ¥{float(cpa):,.0f}" if cpa else "  CPA: -")
        lines.append("")

    return "\n".join(lines)
