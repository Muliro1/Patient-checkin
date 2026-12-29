import type {
    CheckinField,
    CheckinStatus,
  } from "../types/checkin";
  
  
  interface CheckinProgressProps {
    currentField: CheckinField | null;
  
    completedFields: CheckinField[];
  
    skippedFields: CheckinField[];
  
    status: CheckinStatus;
  }
  
  
  interface ProgressStage {
    id: CheckinField | "review";
    label: string;
  }
  
  
  const STAGES: ProgressStage[] = [
    {
      id: "mood",
      label: "Mood",
    },
    {
      id: "pain",
      label: "Pain",
    },
    {
      id: "sleep_hours",
      label: "Sleep",
    },
    {
      id: "symptoms",
      label: "Symptoms",
    },
    {
      id: "review",
      label: "Review",
    },
  ];
  
  
  export default function CheckinProgress({
    currentField,
    completedFields,
    skippedFields,
    status,
  }: CheckinProgressProps) {
    const isCompleted = status === "completed";
  
    const isEmergency = status === "emergency";
  
    const isReviewing =
      status === "awaiting_confirmation";
  
    const resolvedCount =
      completedFields.length + skippedFields.length;
  
    const completedCount =
      resolvedCount + (isCompleted ? 1 : 0);
  
    const percentage = Math.round(
      (completedCount / STAGES.length) * 100
    );
  
    function getStageState(
      stage: ProgressStage
    ): "completed" | "skipped" | "current" | "pending" {
      if (stage.id === "review") {
        if (isCompleted) {
          return "completed";
        }
  
        if (isReviewing) {
          return "current";
        }
  
        return "pending";
      }
  
      if (completedFields.includes(stage.id)) {
        return "completed";
      }
  
      if (skippedFields.includes(stage.id)) {
        return "skipped";
      }
  
      if (
        currentField === stage.id &&
        !isEmergency
      ) {
        return "current";
      }
  
      return "pending";
    }
  
    return (
      <section
        className="progress-section"
        aria-label="Patient check-in progress"
      >
        <div className="progress-heading">
          <h3>Check-in Progress</h3>
  
          <span>
            {isEmergency
              ? "Check-in stopped"
              : isCompleted
                ? "Completed"
                : isReviewing
                  ? "Review your answers"
                  : `${percentage}% complete`}
          </span>
        </div>
  
        <div className="progress-steps">
          {STAGES.map((stage, index) => {
            const stageState = getStageState(stage);
  
            return (
              <div
                key={stage.id}
                className={`progress-step progress-${stageState}`}
                aria-current={
                  stageState === "current"
                    ? "step"
                    : undefined
                }
              >
                <div className="progress-circle">
                  {stageState === "completed"
                    ? "✓"
                    : stageState === "skipped"
                      ? "−"
                      : index + 1}
                </div>
  
                <span>{stage.label}</span>
              </div>
            );
          })}
        </div>
  
        <div className="progress-footer">
          <span>
            {resolvedCount} of 4 questions resolved
          </span>
  
          {skippedFields.length > 0 && (
            <span>
              {skippedFields.length} skipped
            </span>
          )}
        </div>
      </section>
    );
  }
