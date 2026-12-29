import type { PatientRecord } from "../types/checkin";

interface CheckinSummaryProps {
  record: PatientRecord;
  completed: boolean;
  onConfirm?: () => void;
  onCorrect?: () => void;
  loading?: boolean;
}

const MOOD_LABELS: Record<number, string> = {
  1: "Very low",
  2: "Low",
  3: "Okay",
  4: "Good",
  5: "Very good",
};

export default function CheckinSummary({
  record,
  completed,
  onConfirm,
  onCorrect,
  loading = false,
}: CheckinSummaryProps) {
  const moodDisplay =
    record.mood !== null
      ? MOOD_LABELS[record.mood] ?? "Not provided"
      : "Not provided";

  const painDisplay =
    record.pain !== null
      ? `${record.pain}/10`
      : "Not provided";

  const sleepDisplay =
    record.sleep_hours !== null
      ? `${record.sleep_hours} hours`
      : "Not provided";

  const symptomsDisplay =
    record.symptoms === null
      ? "Not provided"
      : record.symptoms.trim() === ""
        ? "None reported"
        : record.symptoms;

  return (
    <section
      className="summary-card"
      aria-labelledby="summary-heading"
    >
      <h2 id="summary-heading">
        {completed
          ? "Completed Patient Record"
          : "Your Check-in Summary"}
      </h2>

      <p className="summary-description">
        {completed
          ? "Your check-in has been reviewed and confirmed."
          : "Please review your information before confirming."}
      </p>

      <div className="summary-grid">
        <div className="summary-item">
          <span>Mood</span>
          <strong>{moodDisplay}</strong>
        </div>

        <div className="summary-item">
          <span>Pain Level</span>
          <strong>{painDisplay}</strong>
        </div>

        <div className="summary-item">
          <span>Sleep</span>
          <strong>{sleepDisplay}</strong>
        </div>

        <div className="summary-item">
          <span>Symptoms</span>
          <strong>{symptomsDisplay}</strong>
        </div>
      </div>

      <div
        className={`confirmation-status ${
          completed ? "status-confirmed" : "status-pending"
        }`}
        role="status"
      >
        {completed
          ? "Confirmed"
          : "Awaiting patient confirmation"}
      </div>

      {!completed && (
        <div className="summary-actions">
          <button
            type="button"
            className="confirm-button"
            onClick={onConfirm}
            disabled={loading || !onConfirm}
          >
            {loading ? "Processing..." : "Confirm Summary"}
          </button>

          <button
            type="button"
            className="correction-button"
            onClick={onCorrect}
            disabled={loading || !onCorrect}
          >
            Make a Correction
          </button>
        </div>
      )}
    </section>
  );
}
