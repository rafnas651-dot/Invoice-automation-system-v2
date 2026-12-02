import apiClient from './client'

export interface FieldMetric {
  precision: number
  recall: number
  f1_score: number
  cer: number
  wer: number
  samples: number
}

export interface EvaluationResult {
  timestamp: string
  ocr_metrics: {
    macro_f1: number
    average_cer: number
    average_wer: number
    categorization_accuracy: number
    field_details: Record<string, FieldMetric>
  }
  anomaly_metrics: {
    confusion_matrix: {
      true_positives: number
      false_positives: number
      true_negatives: number
      false_negatives: number
    }
    precision: number
    recall: number
    specificity: number
    f1_score: number
    accuracy: number
    roc_auc: number
    roc_points: Array<{ threshold: number; fpr: number; tpr: number }>
    detected_anomaly_types: Record<string, { count: number; severity: string }>
  }
  performance_metrics: {
    total_documents_evaluated: number
    total_time_ms: number
    avg_processing_time_per_doc_ms: number
    throughput_docs_per_sec: number
    hardware_profile: string
    meets_sub_2s_sla: boolean
  }
  latex_tables: {
    ocr_table: string
    anomaly_table: string
  }
}

export async function runEvaluation(): Promise<EvaluationResult> {
  const response = await apiClient.get<EvaluationResult>('/api/evaluation/run')
  return response.data
}

export async function getBenfordAnalysis(): Promise<any> {
  const response = await apiClient.get('/api/analytics/benford')
  return response.data
}
