interface CheckinProgressProps {
    messages: string[];
    completed: boolean;
  }
  
  export default function CheckinProgress({
    messages,
    completed,
  }: CheckinProgressProps) {
    const stages = [
      "Mood",
      "Pain",
      "Sleep",
      "Symptoms",
      "Review",
    ];
  
    const currentStage = completed
      ? stages.length
      : Math.min(messages.length, stages.length);
  
    return (
      <section className="progress-section">
        <div className="progress-heading">
          <h3>Check-in Progress</h3>
  
          <span>
            {completed
              ? "Completed"
              : "Check-in in progress"}
          </span>
        </div>
  
        <div className="progress-steps">
          {stages.map((stage, index) => (
            <div
              key={stage}
              className={`progress-step ${
                index < currentStage
                  ? "progress-completed"
                  : ""
              }`}
            >
              <div className="progress-circle">
                {index < currentStage
                  ? "✓"
                  : index + 1}
              </div>
  
              <span>{stage}</span>
            </div>
          ))}
        </div>
      </section>
    );
  }
  