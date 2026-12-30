// Everything the page says lives here. Edit this file, refresh, done.
// A link left as "" is hidden on the page.

export const me = {
  name: 'Rameez',
  title: 'Software Engineer',
  focus: 'Backend development, Java and cloud technologies',
  email: '',
  linkedin: '',
  github: 'https://github.com/RameezP',
  resume: '', // e.g. 'assets/Rameez-Resume.pdf'
};

export const about = {
  intro:
    "I'm a Computer Engineering student in Pune. I enjoy building backend systems and AI-powered applications, and I'm going deeper into cloud, DevOps and secure software.",
  education: {
    college: 'Vishwakarma Institute of Technology, Pune',
    degree: 'Computer Engineering (Software Engineering)',
    year: 'Class of 2028',
    score: 'CPI 8.85',
  },
  skills: [
    'Java & OOP',
    'Python',
    'REST APIs & backend',
    'SQL & databases',
    'Git & GitHub',
    'Cloud & DevOps fundamentals',
  ],
};

// flow: the steps drawn in the diagram. hub: true draws the first item as a centre
// that the others connect to, for things that do not run in a fixed order.
export const featured = [
  {
    name: 'AI Threat Modelling System',
    what: 'A multi-agent platform that drafts security requirements, traces every threat and writes a structured risk report for a person to approve.',
    did: "Worked on Team 3's agents: development, testing, pipeline integration and frontend integration.",
    tech: ['Python', 'FastAPI', 'Ollama', 'PostgreSQL', 'MITRE ATT&CK', 'CAPEC'],
    flow: ['Threat data', 'Requirements agent', 'Trace & audit agent', 'Consistency agent', 'Human review'],
    code: 'https://github.com/RameezP/AI-Threat-Model-Team-3',
  },
  {
    name: 'Kintsu Care',
    what: 'An oncology care platform that gives clinical teams, pharmacy, nursing, patients and administrators their own role-based view of one care process.',
    did: 'Worked on system architecture, role-based workflows, user stories and clinical safety logic.',
    tech: ['React', 'FastAPI', 'REST APIs', 'SQL', 'FHIR / HL7 concepts'],
    hub: true,
    flow: ['Care workflow', 'Clinical team', 'Pharmacy', 'Nursing', 'Patients', 'Administration'],
    live: 'https://kintsu-oncology-mvp.onrender.com',
    liveNote: 'Free hosting, so it can take a minute to wake up',
  },
  {
    name: 'ChurnShield',
    what: 'Predicts which telecom customers are likely to leave, explains why, and sorts them by risk so a team knows who to contact first.',
    did: 'Worked on data preprocessing, feature engineering, model training and tuning, risk classification and SHAP explanations.',
    tech: ['Python', 'Pandas', 'Scikit-learn', 'XGBoost', 'Optuna', 'SHAP'],
    flow: ['Customer data', 'Preprocessing', 'XGBoost model', 'SHAP explanation', 'Risk level'],
    code: 'https://github.com/RameezP/ChurnShield',
  },
  {
    name: 'DermaVision AI',
    what: 'Reads a face photo to find skin lesions, map facial zones, measure pigmentation and show progress over time.',
    did: 'Integrated YOLO detection, facial landmark mapping and OpenCV analysis with the backend and frontend.',
    tech: ['Python', 'FastAPI', 'React', 'YOLOv8', 'MediaPipe', 'OpenCV'],
    flow: ['Face photo', 'YOLOv8 lesions', 'MediaPipe zones', 'OpenCV pigmentation', 'Skin report'],
    code: 'https://github.com/RameezP/VIBE-CODERS',
    codeLabel: 'Read the overview',
  },
];

export const more = [
  { name: 'ChurnShield One', what: 'Churn prediction for telecom, streaming and banking, with AI-written retention plans', tech: 'FastAPI, React, XGBoost', url: 'https://github.com/RameezP/CODEAMBLE-TZEN1-ChurnShield' },
  { name: 'Yarn Inventory', what: 'Inventory management web app', tech: 'Node.js, Express, React, MySQL', url: 'https://github.com/RameezP/yarn-inventory' },
  { name: 'Review-Scan', what: 'Classifies product reviews with trained models', tech: 'FastAPI, scikit-learn, React', url: 'https://github.com/RameezP/Review-Scan' },
  { name: 'Self Chat', what: 'Encrypted notes, clipboard and file sync between a phone and a laptop, with no cloud', tech: 'Kotlin, Node.js', tag: 'AI-assisted', url: 'https://github.com/RameezP/SelfChat' },
  { name: 'PayLog', what: 'Private, offline log of what each payment was for', tech: 'Kotlin, Android', tag: 'AI-assisted', url: 'https://github.com/RameezP/PayLoq' },
  { name: 'Assignment Host', what: 'Small service that serves text files by number', tech: 'Flask', url: 'https://github.com/RameezP/assignment_host' },
  { name: 'CI/CD Pipelines', what: 'Final project for the IBM CI/CD course', tech: 'GitHub Actions, Tekton, OpenShift', tag: 'Coursework', url: 'https://github.com/RameezP/ci-cd-final-project' },
  { name: 'Embedded AI', what: 'Final project for an IBM AI application course', tech: 'Python, HTML', tag: 'Coursework', url: 'https://github.com/RameezP/oaqjp-final-project-emb-ai' },
];

// Typed out on the laptop in the first scene.
export const laptopCode = [
  '@RestController',
  'class PortfolioApi {',
  '',
  '  @GetMapping("/rameez")',
  '  Developer hello() {',
  '    return new Developer(',
  '      "Rameez", "Pune",',
  '      List.of("Java", "Python", "SQL")',
  '    );',
  '  }',
  '}',
];
