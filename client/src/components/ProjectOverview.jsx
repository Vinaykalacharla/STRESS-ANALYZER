const SECTIONS = [
  {
    title: "Objective",
    items: [
      "Detect mental stress using voice signals",
      "Avoid questionnaires and wearable devices",
      "Use AI for fast, non-intrusive screening",
      "Provide explainable and understandable results",
    ],
  },
  {
    title: "Workflow",
    items: [
      "Record 10 to 20 seconds of speech in the browser",
      "Apply noise gating and amplitude normalization",
      "Extract MFCC, pitch, energy, and zero crossing metrics",
      "Score the features and explain why stress is predicted",
    ],
  },
  {
    title: "Model Strategy",
    items: [
      "CNN-LSTM ready pipeline for speech pattern learning",
      "Explainable feature scoring for transparent output",
      "Designed for emotional speech datasets and future retraining",
      "Outputs severity, confidence, drivers, and suggestions",
    ],
  },
  {
    title: "Use Cases",
    items: [
      "Student stress monitoring",
      "Employee wellness screening",
      "Call center stress analysis",
      "Telemedicine and mental-health triage support",
    ],
  },
  {
    title: "Advantages",
    items: [
      "Non-intrusive and fast",
      "No wearable devices needed",
      "Real-time stress detection",
      "Easy to use and scalable",
    ],
  },
  {
    title: "Limitations",
    items: [
      "Depends on microphone quality",
      "Affected by background noise",
      "Accuracy varies between individuals",
      "Needs more real-world training data",
    ],
  },
  {
    title: "Future Scope",
    items: [
      "Mobile application development",
      "Multilingual stress detection",
      "Emotion and stress combined analysis",
      "Integration with wearable devices",
    ],
  },
];

function ProjectOverview() {
  return (
    <section className="glass-panel overview-panel">
      <div className="section-heading">
        <span className="eyebrow">Project brief</span>
        <h2>Voice-first stress screening with explainable AI</h2>
      </div>

      <div className="overview-grid">
        {SECTIONS.map((section) => (
          <article key={section.title} className="overview-card">
            <h3>{section.title}</h3>
            <ul>
              {section.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </section>
  );
}

export default ProjectOverview;
