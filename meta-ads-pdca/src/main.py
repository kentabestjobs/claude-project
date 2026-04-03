"""
Phase 1 エントリポイント
データ取得 → BigQuery蓄積 → レポート生成
"""

import os
from dotenv import load_dotenv

load_dotenv("config/.env")

from fetcher import init_api, fetch_campaign_insights, fetch_adset_insights, fetch_ad_insights
from uploader import ensure_dataset, upload
from reporter import get_summary, get_adset_summary, format_report


def run():
    print("=== Meta Ads PDCA Phase 1 開始 ===\n")

    # 1. Meta API 初期化
    print("[1] Meta API 初期化...")
    init_api()

    # 2. BigQuery データセット確認
    print("[2] BigQuery データセット確認...")
    ensure_dataset()

    # 3. データ取得（過去7日間）
    print("[3] データ取得中...")
    campaign_df = fetch_campaign_insights(days=7)
    adset_df = fetch_adset_insights(days=7)
    ad_df = fetch_ad_insights(days=7)

    print(f"  キャンペーン: {len(campaign_df)}件")
    print(f"  広告セット: {len(adset_df)}件")
    print(f"  広告: {len(ad_df)}件")

    # 4. BigQuery にアップロード
    print("\n[4] BigQuery にアップロード中...")
    upload(campaign_df, "campaign_insights")
    upload(adset_df, "adset_insights")
    upload(ad_df, "ad_insights")

    # 5. レポート生成
    print("\n[5] レポート生成中...")
    summary = get_summary(days=7)
    report = format_report(summary)
    print("\n" + report)

    # レポートをファイルに保存
    from datetime import datetime
    report_path = f"reports/report_{datetime.now().strftime('%Y%m%d_%H%M%S')}.txt"
    os.makedirs("reports", exist_ok=True)
    with open(report_path, "w", encoding="utf-8") as f:
        f.write(report)
    print(f"レポート保存: {report_path}")

    print("\n=== Phase 1 完了 ===")


if __name__ == "__main__":
    run()
