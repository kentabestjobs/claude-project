"""
BigQuery アップロードモジュール
取得したMetaデータをBigQueryに蓄積する
"""

import os
import pandas as pd
from google.cloud import bigquery


def get_client() -> bigquery.Client:
    return bigquery.Client(project=os.environ["GCP_PROJECT_ID"])


def upload(df: pd.DataFrame, table_name: str) -> None:
    """DataFrameをBigQueryにアップロード（追記）"""
    if df.empty:
        print(f"[uploader] {table_name}: データなし、スキップ")
        return

    client = get_client()
    dataset = os.environ.get("BQ_DATASET", "meta_ads")
    table_id = f"{os.environ['GCP_PROJECT_ID']}.{dataset}.{table_name}"

    job_config = bigquery.LoadJobConfig(
        write_disposition=bigquery.WriteDisposition.WRITE_APPEND,
        autodetect=True,
    )

    # object型カラムを文字列に変換（BigQuery互換）
    for col in df.select_dtypes(include="object").columns:
        df[col] = df[col].astype(str)

    job = client.load_table_from_dataframe(df, table_id, job_config=job_config)
    job.result()

    print(f"[uploader] {table_name}: {len(df)}行をアップロード完了")


def ensure_dataset() -> None:
    """データセットが存在しなければ作成"""
    client = get_client()
    dataset_id = f"{os.environ['GCP_PROJECT_ID']}.{os.environ.get('BQ_DATASET', 'meta_ads')}"

    try:
        client.get_dataset(dataset_id)
        print(f"[uploader] データセット {dataset_id} は既存")
    except Exception:
        dataset = bigquery.Dataset(dataset_id)
        dataset.location = "US"
        client.create_dataset(dataset)
        print(f"[uploader] データセット {dataset_id} を作成")
