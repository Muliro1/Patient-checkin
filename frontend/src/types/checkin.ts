export interface PatientRecord {
    mood: number | null;
    pain: number | null;
    sleep_hours: number | null;
    symptoms: string | null;
    confirmed: boolean;
  }
  
  export type CheckinField =
    | "mood"
    | "pain"
    | "sleep_hours"
    | "symptoms";
  
  export type CheckinStatus =
    | "in_progress"
    | "needs_clarification"
    | "awaiting_confirmation"
    | "completed"
    | "emergency";
  
  export interface ChatResponse {
    session_id: string;
  
    reply: string;
  
    status: CheckinStatus;
  
    record: PatientRecord | null;
  
    current_field: CheckinField | null;
  
    completed_fields: CheckinField[];
  
    skipped_fields: CheckinField[];
  }
  
  export interface ChatMessage {
    id: string;
  
    role: "assistant" | "patient";
  
    content: string;
  }
