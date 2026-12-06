const { GoogleGenAI, Type } = require('@google/genai');

const MODEL_NAME = 'gemini-2.5-flash';

const hasValidApiKey = () => {
  const key = (process.env.GEMINI_API_KEY || '').trim();
  return (
    key.length > 10 &&
    !key.includes('your_free_google_ai_studio') &&
    !key.includes('placeholder')
  );
};

const getClient = () => {
  if (!hasValidApiKey()) return null;
  return new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY.trim() });
};

const callGeminiStructured = async (prompt, responseSchema) => {
  const ai = getClient();
  if (!ai) {
    throw new Error('NO_GEMINI_API_KEY');
  }

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema,
      temperature: 0.4,
    },
  });

  const text = response.text;
  return JSON.parse(text);
};

// Role skill catalog used for intelligent fallback when GEMINI_API_KEY is absent
const ROLE_SKILL_CATALOG = {
  'full stack developer': [
    'JavaScript', 'TypeScript', 'React', 'Node.js', 'Express.js', 'MongoDB',
    'SQL', 'REST APIs', 'Git', 'Docker', 'HTML/CSS', 'System Design',
  ],
  'frontend developer': [
    'JavaScript', 'TypeScript', 'React', 'HTML/CSS', 'Tailwind CSS',
    'State Management', 'Web Performance', 'Accessibility', 'Testing', 'Git',
  ],
  'backend developer': [
    'Node.js', 'Express.js', 'Python', 'Java', 'SQL', 'MongoDB', 'REST APIs',
    'Authentication/JWT', 'Caching (Redis)', 'Docker', 'System Design', 'Microservices',
  ],
  'data scientist': [
    'Python', 'Pandas', 'NumPy', 'Scikit-Learn', 'SQL', 'Statistics',
    'Data Visualization', 'Machine Learning', 'Deep Learning', 'Feature Engineering',
  ],
  'ai / ml engineer': [
    'Python', 'PyTorch', 'TensorFlow', 'Machine Learning', 'LLMs & Prompt Engineering',
    'Vector Databases', 'SQL', 'FastAPI', 'Docker', 'Linear Algebra',
  ],
  'cloud / devops engineer': [
    'Linux', 'Docker', 'Kubernetes', 'AWS / GCP / Azure', 'CI/CD',
    'Terraform', 'Networking', 'Shell Scripting', 'Monitoring', 'Git',
  ],
  'software development engineer': [
    'Data Structures', 'Algorithms', 'OOP', 'DBMS', 'Operating Systems',
    'Computer Networks', 'Git', 'Problem Solving', 'System Design', 'SQL',
  ],
};

const normalizeToken = (str) => String(str || '').trim().toLowerCase();

const getTargetSkillList = (targetRole, jobDescription = '') => {
  const roleKey = normalizeToken(targetRole);
  let matchedCatalog = ROLE_SKILL_CATALOG['software development engineer'];
  for (const [k, list] of Object.entries(ROLE_SKILL_CATALOG)) {
    if (roleKey.includes(k) || k.includes(roleKey)) {
      matchedCatalog = list;
      break;
    }
  }

  if (jobDescription && jobDescription.trim().length > 20) {
    const jdLower = jobDescription.toLowerCase();
    const commonTech = [
      'JavaScript', 'TypeScript', 'React', 'Next.js', 'Node.js', 'Express',
      'Python', 'Java', 'C++', 'SQL', 'MongoDB', 'PostgreSQL', 'AWS', 'Docker',
      'Kubernetes', 'Git', 'REST API', 'GraphQL', 'Tailwind', 'Redis',
      'Machine Learning', 'Data Structures', 'Algorithms', 'CI/CD', 'Linux',
    ];
    const jdExtracted = commonTech.filter((t) => jdLower.includes(t.toLowerCase()));
    const merged = Array.from(new Set([...jdExtracted, ...matchedCatalog]));
    return merged.slice(0, 12);
  }
  return matchedCatalog;
};

// 1. Career Guidance
const generateCareerGuidance = async (userProfile) => {
  const schema = {
    type: Type.OBJECT,
    properties: {
      recommendations: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            role: { type: Type.STRING },
            matchPercentage: { type: Type.NUMBER },
            description: { type: Type.STRING },
            salaryRange: { type: Type.STRING },
            demandOutlook: { type: Type.STRING },
            keyStrengths: { type: Type.ARRAY, items: { type: Type.STRING } },
            growthAreas: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ['role', 'matchPercentage', 'description', 'salaryRange', 'demandOutlook', 'keyStrengths', 'growthAreas'],
        },
      },
    },
    required: ['recommendations'],
  };

  const prompt = `Analyze this student profile and recommend the top 3 optimal technology career paths.
Student Profile:
- Degree & Branch: ${userProfile.degree} in ${userProfile.branch}
- CGPA: ${userProfile.cgpa}/10
- Passing Year: ${userProfile.passingYear}
- Current Skills: ${(userProfile.skills || []).join(', ') || 'None specified'}
- Certifications: ${(userProfile.certifications || []).join(', ') || 'None specified'}
- Target Role / Aspirations: ${userProfile.targetRole || 'Open'} - ${userProfile.careerAspirations || 'Strong placement readiness'}
- Baseline Assessment Score: ${userProfile.baselineAssessment?.score || 0}%

Return exactly 3 career recommendations ordered from highest to lowest alignment percentage (0-100), with realistic Indian & global entry-level salary outlook, market demand outlook, key strengths from their profile, and growth areas.`;

  try {
    const data = await callGeminiStructured(prompt, schema);
    return { ...data, isFallback: false };
  } catch {
    const skillsLower = (userProfile.skills || []).map(normalizeToken);
    const hasWeb = skillsLower.some((s) => ['react', 'javascript', 'node', 'html', 'css', 'mern', 'express'].some((k) => s.includes(k)));
    const hasData = skillsLower.some((s) => ['python', 'ml', 'ai', 'data', 'pandas', 'sql'].some((k) => s.includes(k)));
    const cgpaBonus = Math.min(8, Math.round((userProfile.cgpa || 7) - 5));

    const candidates = [
      {
        role: userProfile.targetRole || 'Full Stack Developer',
        matchPercentage: Math.min(96, (hasWeb ? 84 : 74) + cgpaBonus),
        description: 'Designs and builds scalable end-to-end web applications covering responsive frontends, RESTful APIs, and database architecture.',
        salaryRange: '6 - 14 LPA (Entry-Level) | $75k - $110k Global',
        demandOutlook: 'Very High Demand across product startups, SaaS companies, and enterprise digital teams',
        keyStrengths: (userProfile.skills || []).slice(0, 3).length ? (userProfile.skills || []).slice(0, 3) : ['Academic Foundation', 'Problem Solving'],
        growthAreas: ['System Design Basics', 'Automated Testing', 'Cloud Deployment'],
      },
      {
        role: hasData ? 'AI / ML Engineer' : 'Software Development Engineer (SDE)',
        matchPercentage: Math.min(93, (hasData ? 83 : 78) + cgpaBonus),
        description: hasData
          ? 'Develops data pipelines, machine learning models, and LLM-powered intelligent software products.'
          : 'Builds core software systems with strong focus on Data Structures, Algorithms, OOP, and distributed backend reliability.',
        salaryRange: '7 - 16 LPA (Entry-Level) | $85k - $125k Global',
        demandOutlook: 'High Demand in product engineering and campus placement drives',
        keyStrengths: ['Computer Science Fundamentals', `CGPA ${userProfile.cgpa || 7.5}/10`],
        growthAreas: hasData ? ['MLOps & Model Serving', 'Deep Learning'] : ['Competitive DSA Practice', 'Concurrency & OS'],
      },
      {
        role: 'Cloud & DevOps Engineer',
        matchPercentage: Math.min(88, 69 + cgpaBonus),
        description: 'Automates CI/CD pipelines, container orchestration, and resilient cloud infrastructure for modern engineering teams.',
        salaryRange: '6 - 12 LPA (Entry-Level) | $80k - $115k Global',
        demandOutlook: 'Steady High Growth as enterprises modernize legacy workloads',
        keyStrengths: ['Analytical Thinking', 'Core CS Knowledge'],
        growthAreas: ['Docker & Kubernetes', 'AWS/GCP Fundamentals', 'Infrastructure as Code'],
      },
    ];

    candidates.sort((a, b) => b.matchPercentage - a.matchPercentage);
    return { recommendations: candidates, isFallback: true };
  }
};

// 2. Skill Gap Analysis
const analyzeSkillGap = async (userProfile, targetRole, jobDescription = '') => {
  const schema = {
    type: Type.OBJECT,
    properties: {
      targetRole: { type: Type.STRING },
      matchPercentage: { type: Type.NUMBER },
      matchedSkills: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            skill: { type: Type.STRING },
            proficiencyNote: { type: Type.STRING },
          },
          required: ['skill', 'proficiencyNote'],
        },
      },
      missingCompetencies: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            skill: { type: Type.STRING },
            priority: { type: Type.STRING },
            reason: { type: Type.STRING },
            recommendedFocus: { type: Type.STRING },
          },
          required: ['skill', 'priority', 'reason', 'recommendedFocus'],
        },
      },
      summary: { type: Type.STRING },
    },
    required: ['targetRole', 'matchPercentage', 'matchedSkills', 'missingCompetencies', 'summary'],
  };

  const prompt = `Perform an industry-grade skill gap analysis for this student.
Target Role: ${targetRole}
Job Description (if provided): ${jobDescription || 'Standard industry expectations for entry-level / junior ' + targetRole}
Student Current Skills: ${(userProfile.skills || []).join(', ') || 'None'}
Student Certifications: ${(userProfile.certifications || []).join(', ') || 'None'}
Academic Background: ${userProfile.degree} in ${userProfile.branch}, CGPA ${userProfile.cgpa}

Compare current skills against real-world requirements for ${targetRole}. Classify priority as "High", "Medium", or "Low". Return matchPercentage (0-100).`;

  try {
    const data = await callGeminiStructured(prompt, schema);
    return { ...data, isFallback: false };
  } catch {
    const required = getTargetSkillList(targetRole, jobDescription);
    const userSkills = (userProfile.skills || []).map((s) => s.trim()).filter(Boolean);
    const userSkillsLower = userSkills.map(normalizeToken);

    const matchedSkills = [];
    const missingCompetencies = [];

    required.forEach((reqSkill, idx) => {
      const reqLower = normalizeToken(reqSkill);
      const found = userSkillsLower.some(
        (us) => us.includes(reqLower) || reqLower.includes(us)
      );
      if (found) {
        matchedSkills.push({
          skill: reqSkill,
          proficiencyNote: 'Aligned with your current profile; reinforce through applied projects.',
        });
      } else {
        const priority = idx < 4 ? 'High' : idx < 8 ? 'Medium' : 'Low';
        missingCompetencies.push({
          skill: reqSkill,
          priority,
          reason: `Core expectation for ${targetRole} interviews and production workflows.`,
          recommendedFocus: `Build a hands-on mini-project and solve practice problems using ${reqSkill}.`,
        });
      }
    });

    const matchPercentage = required.length
      ? Math.round((matchedSkills.length / required.length) * 100)
      : 50;

    return {
      targetRole,
      matchPercentage,
      matchedSkills,
      missingCompetencies,
      summary: `You currently match ${matchedSkills.length} of ${required.length} key competencies for ${targetRole} (${matchPercentage}%). Focus first on High-priority gaps to become placement-ready.`,
      isFallback: true,
    };
  }
};

// 3. Adaptive Learning Roadmap
const generateLearningRoadmap = async (userProfile, targetRole, missingCompetencies = []) => {
  const schema = {
    type: Type.OBJECT,
    properties: {
      title: { type: Type.STRING },
      overview: { type: Type.STRING },
      estimatedWeeks: { type: Type.NUMBER },
      phases: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            phaseNumber: { type: Type.NUMBER },
            title: { type: Type.STRING },
            duration: { type: String },
            weeklyGoals: { type: Type.ARRAY, items: { type: Type.STRING } },
            milestones: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  description: { type: Type.STRING },
                  topics: { type: Type.ARRAY, items: { type: Type.STRING } },
                  resources: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        title: { type: Type.STRING },
                        type: { type: Type.STRING },
                        url: { type: String },
                      },
                      required: ['title', 'type', 'url'],
                    },
                  },
                },
                required: ['title', 'description', 'topics', 'resources'],
              },
            },
          },
          required: ['phaseNumber', 'title', 'duration', 'weeklyGoals', 'milestones'],
        },
      },
    },
    required: ['title', 'overview', 'estimatedWeeks', 'phases'],
  };

  const gapNames = missingCompetencies.map((g) => g.skill || g).join(', ');
  const prompt = `Create an adaptive, time-phased 8-to-10 week learning roadmap for a student targeting "${targetRole}".
Current Skills: ${(userProfile.skills || []).join(', ') || 'Foundational programming'}
Identified Skill Gaps: ${gapNames || 'Core frameworks, DSA, System Design, Deployment'}
Generate 3 structured phases with weekly goals and 3 actionable milestones per phase. Include reputable free learning resource links (MDN, freeCodeCamp, GeeksforGeeks, Roadmap.sh, official docs).`;

  try {
    const data = await callGeminiStructured(prompt, schema);
    return { ...data, isFallback: false };
  } catch {
    const gapList = missingCompetencies.map((g) => g.skill || g);
    const primaryGap = gapList[0] || 'Core Frameworks & Architecture';
    const secondaryGap = gapList[1] || 'Databases & API Design';
    const tertiaryGap = gapList[2] || 'Testing, Cloud & Deployment';

    return {
      title: `${targetRole} Placement Mastery Roadmap`,
      overview: `A structured 8-week adaptive plan bridging your current skills with ${targetRole} placement requirements.`,
      estimatedWeeks: 8,
      phases: [
        {
          phaseNumber: 1,
          title: 'Phase 1: Core Foundations & Problem Solving',
          duration: 'Weeks 1 - 3',
          weeklyGoals: [
            'Solve 15+ DSA problems (Arrays, Strings, Hashing, Recursion)',
            `Strengthen fundamentals in ${primaryGap}`,
            'Review CS Core: DBMS normalization, OOP principles, OS scheduling',
          ],
          milestones: [
            {
              title: `Master ${primaryGap} Fundamentals`,
              description: `Build solid conceptual clarity and complete small coding exercises in ${primaryGap}.`,
              topics: [primaryGap, 'Clean Code Practices', 'Debugging'],
              resources: [
                { title: 'MDN / Official Documentation', type: 'Docs', url: 'https://developer.mozilla.org/' },
                { title: 'Roadmap.sh Interactive Guide', type: 'Guide', url: 'https://roadmap.sh/' },
              ],
            },
            {
              title: 'Data Structures & Algorithms Sprint',
              description: 'Practice sliding window, two pointers, stacks, queues, and binary search.',
              topics: ['Time & Space Complexity', 'Arrays & Hashing', 'Trees & Graphs Basics'],
              resources: [
                { title: 'NeetCode Practice Sheet', type: 'Practice', url: 'https://neetcode.io/' },
                { title: 'GeeksforGeeks DSA', type: 'Tutorial', url: 'https://www.geeksforgeeks.org/data-structures/' },
              ],
            },
            {
              title: 'Core CS Placement Refresher',
              description: 'Revise ACID properties, indexing, HTTP lifecycle, and process synchronization.',
              topics: ['DBMS & SQL Joins', 'Operating Systems', 'Computer Networks'],
              resources: [
                { title: 'CS Fundamentals Notes', type: 'Article', url: 'https://www.geeksforgeeks.org/computer-science-projects/' },
              ],
            },
          ],
        },
        {
          phaseNumber: 2,
          title: 'Phase 2: Applied Engineering & Skill Gap Closure',
          duration: 'Weeks 4 - 6',
          weeklyGoals: [
            `Complete hands-on implementation with ${secondaryGap}`,
            'Build 1 portfolio-ready project with authentication & persistence',
            'Practice writing modular, production-grade code',
          ],
          milestones: [
            {
              title: `Build with ${secondaryGap}`,
              description: `Apply ${secondaryGap} inside a real-world feature module with error handling.`,
              topics: [secondaryGap, 'Validation & Security', 'API Integration'],
              resources: [
                { title: 'freeCodeCamp Full Curriculum', type: 'Course', url: 'https://www.freecodecamp.org/' },
              ],
            },
            {
              title: 'Capstone Portfolio Project',
              description: `Design and implement a full end-to-end project tailored for ${targetRole} interviews.`,
              topics: ['Architecture Design', 'CRUD & State Management', 'Documentation'],
              resources: [
                { title: 'GitHub Student Portfolio Guide', type: 'Guide', url: 'https://docs.github.com/' },
              ],
            },
            {
              title: 'Code Quality & Version Control',
              description: 'Adopt Git branching, environment config management, and automated linting/tests.',
              topics: ['Git Workflows', 'Unit Testing', 'REST Best Practices'],
              resources: [
                { title: 'Pro Git Book', type: 'Book', url: 'https://git-scm.com/book/en/v2' },
              ],
            },
          ],
        },
        {
          phaseNumber: 3,
          title: 'Phase 3: Deployment, Mock Interviews & Placement Sprint',
          duration: 'Weeks 7 - 8',
          weeklyGoals: [
            `Integrate ${tertiaryGap} into your capstone project`,
            'Complete 3 full AI Mock Interviews and refine STAR behavioral stories',
            'Achieve 80%+ ATS match on tailored resume',
          ],
          milestones: [
            {
              title: `Productionize with ${tertiaryGap}`,
              description: `Deploy your project live and configure ${tertiaryGap} monitoring/builds.`,
              topics: [tertiaryGap, 'CI/CD', 'Cloud Hosting'],
              resources: [
                { title: 'Vercel Deployment Docs', type: 'Docs', url: 'https://vercel.com/docs' },
              ],
            },
            {
              title: 'Company-Specific Aptitude & Technical Drills',
              description: 'Take timed aptitude & technical tests in the Placement Prep module.',
              topics: ['Quantitative Speed', 'Logical Reasoning', 'Debugging MCQs'],
              resources: [
                { title: 'EduPath Placement Prep Module', type: 'Platform', url: '/placement-prep' },
              ],
            },
            {
              title: 'Final Resume & Mock Interview Polish',
              description: 'Score 80+ on ATS Resume Analyzer and complete final mock interview rounds.',
              topics: ['STAR Framework', 'Project Deep-Dive', 'ATS Optimization'],
              resources: [
                { title: 'EduPath AI Mock Interview', type: 'Platform', url: '/mock-interview' },
              ],
            },
          ],
        },
      ],
      isFallback: true,
    };
  }
};

// 4. AI Mock Interview Questions
const generateInterviewQuestions = async (targetRole, difficulty = 'Entry-Level', skills = []) => {
  const schema = {
    type: Type.OBJECT,
    properties: {
      questions: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            index: { type: Type.NUMBER },
            type: { type: Type.STRING },
            question: { type: Type.STRING },
            expectedKeyPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ['index', 'type', 'question', 'expectedKeyPoints'],
        },
      },
    },
    required: ['questions'],
  };

  const prompt = `Generate exactly 5 sequential interview questions for a ${difficulty} "${targetRole}" candidate.
Candidate skills: ${skills.join(', ') || 'General CS & Web Development'}.
Mix: 3 Technical questions (role-specific + CS fundamentals), 1 System/Scenario problem-solving question, and 1 Behavioral question.
For "type", use only "Technical", "System/Scenario", or "Behavioral". Number "index" 1 through 5.`;

  try {
    const data = await callGeminiStructured(prompt, schema);
    return { ...data, isFallback: false };
  } catch {
    const primarySkill = skills[0] || 'your primary programming language';
    return {
      questions: [
        {
          index: 1,
          type: 'Technical',
          question: `For a ${targetRole} role, how do you structure an application or module in ${primarySkill} to keep it maintainable, testable, and performant?`,
          expectedKeyPoints: ['Separation of concerns', 'Modularity/reusability', 'Error handling', 'Performance considerations'],
        },
        {
          index: 2,
          type: 'Technical',
          question: 'Explain the difference between time complexity and space complexity. How would you optimize a slow database query or an O(n^2) data processing loop?',
          expectedKeyPoints: ['Big-O notation', 'Indexing / caching', 'Hash maps or sorting', 'Trade-offs between memory and speed'],
        },
        {
          index: 3,
          type: 'System/Scenario',
          question: `Suppose a production feature you built for ${targetRole} suddenly experiences a spike in traffic and latency rises sharply. Walk me through how you would diagnose and resolve it.`,
          expectedKeyPoints: ['Logs & metrics inspection', 'Bottleneck isolation (DB/API/Frontend)', 'Caching / pagination / rate limiting', 'Post-mortem prevention'],
        },
        {
          index: 4,
          type: 'Technical',
          question: 'How does authentication using JWT (JSON Web Tokens) work end-to-end, and what security precautions should be taken?',
          expectedKeyPoints: ['Header-Payload-Signature', 'Stateless verification', 'Token expiration & HTTPS', 'Secret management / XSS & CSRF awareness'],
        },
        {
          index: 5,
          type: 'Behavioral',
          question: 'Tell me about a challenging technical bug or tight project deadline you faced. How did you approach resolving it and what did you learn?',
          expectedKeyPoints: ['STAR format (Situation, Task, Action, Result)', 'Ownership & debugging strategy', 'Collaboration/communication', 'Measurable outcome'],
        },
      ],
      isFallback: true,
    };
  }
};

// 5. Evaluate Single Interview Answer
const evaluateInterviewAnswer = async (targetRole, questionObj, userAnswer) => {
  const schema = {
    type: Type.OBJECT,
    properties: {
      score: { type: Type.NUMBER },
      fluencyCheck: { type: Type.STRING },
      feedback: { type: Type.STRING },
      strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
      improvements: { type: Type.ARRAY, items: { type: Type.STRING } },
    },
    required: ['score', 'fluencyCheck', 'feedback', 'strengths', 'improvements'],
  };

  const prompt = `Evaluate this candidate's interview answer for a ${targetRole} position.
Question (${questionObj.type}): ${questionObj.question}
Expected Key Points: ${(questionObj.expectedKeyPoints || []).join(', ')}
Candidate Answer: "${userAnswer}"

Score out of 10 (integer or 0.5 step). Assess clarity/fluency ("Clear & Structured", "Adequate", or "Needs Structure"), give concise actionable feedback, 2 strengths, and 2 improvements.`;

  try {
    const data = await callGeminiStructured(prompt, schema);
    return { ...data, isFallback: false };
  } catch {
    const answerTrimmed = String(userAnswer || '').trim();
    const words = answerTrimmed.split(/\s+/).filter(Boolean);
    const wordCount = words.length;
    const answerLower = answerTrimmed.toLowerCase();

    const keyPoints = questionObj.expectedKeyPoints || [];
    let hits = 0;
    keyPoints.forEach((kp) => {
      const tokens = kp.toLowerCase().split(/[^a-z0-9]+/).filter((t) => t.length > 3);
      if (tokens.some((t) => answerLower.includes(t))) {
        hits += 1;
      }
    });

    let score = 4;
    if (wordCount >= 15) score += 1.5;
    if (wordCount >= 35) score += 1.5;
    if (wordCount >= 60) score += 0.5;
    score += Math.min(2.5, hits * 0.8);
    if (wordCount < 6) score = 2;
    score = Math.min(10, Math.max(1, Math.round(score * 10) / 10));

    const fluencyCheck =
      wordCount >= 30
        ? 'Clear & Well-Articulated'
        : wordCount >= 12
        ? 'Moderate Clarity — Expand with Examples'
        : 'Too Brief — Needs Depth & Structure';

    return {
      score,
      fluencyCheck,
      feedback:
        wordCount < 15
          ? 'Your response is quite brief. Aim for 3–5 structured sentences covering the core concept, trade-offs, and a concrete example.'
          : `Good attempt covering key concepts (${hits}/${keyPoints.length} expected themes detected). Tighten your explanation with concrete metrics or real project examples.`,
      strengths:
        wordCount >= 15
          ? ['Addressed the prompt directly', 'Readable phrasing and relevant terminology']
          : ['Concise direct start'],
      improvements: [
        keyPoints.length
          ? `Explicitly touch on: ${keyPoints.slice(0, 2).join(', ')}`
          : 'Include specific technical mechanisms',
        'Use a concrete project scenario or STAR structure to back up claims',
      ],
      isFallback: true,
    };
  }
};

// 6. AI Resume & Job Matching
const analyzeResumeMatch = async (resumeText, targetRole, jobDescription = '') => {
  const schema = {
    type: Type.OBJECT,
    properties: {
      atsScore: { type: Type.NUMBER },
      matchedKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
      missingKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
      sectionFeedback: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            section: { type: Type.STRING },
            status: { type: Type.STRING },
            comment: { type: Type.STRING },
          },
          required: ['section', 'status', 'comment'],
        },
      },
      suggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
      summary: { type: Type.STRING },
    },
    required: ['atsScore', 'matchedKeywords', 'missingKeywords', 'sectionFeedback', 'suggestions', 'summary'],
  };

  const trimmedResume = String(resumeText || '').slice(0, 8000);
  const prompt = `Act as an ATS (Applicant Tracking System) and Technical Recruiter.
Target Role: ${targetRole}
Job Description: ${jobDescription || 'Standard industry job requirements for ' + targetRole}
Resume Content:
"""
${trimmedResume}
"""
Evaluate ATS compatibility (0-100), list matched keywords, missing keywords, section-by-section feedback (Summary/Profile, Skills, Projects/Experience, Education), and 4 concrete bullet-point improvement suggestions.`;

  try {
    const data = await callGeminiStructured(prompt, schema);
    return { ...data, isFallback: false };
  } catch {
    const textLower = trimmedResume.toLowerCase();
    const targetKeywords = getTargetSkillList(targetRole, jobDescription);
    const matchedKeywords = [];
    const missingKeywords = [];

    targetKeywords.forEach((kw) => {
      if (textLower.includes(kw.toLowerCase().split(' ')[0])) {
        matchedKeywords.push(kw);
      } else {
        missingKeywords.push(kw);
      }
    });

    const hasProjects = /project|built|developed|implemented/i.test(trimmedResume);
    const hasMetrics = /\d+%|\d+\+|\bimproved\b|\breduced\b|\bincreased\b/i.test(trimmedResume);
    const hasEducation = /b\.?tech|b\.?e|bachelor|cgpa|gpa|university|college/i.test(trimmedResume);

    const keywordScore = targetKeywords.length
      ? (matchedKeywords.length / targetKeywords.length) * 65
      : 35;
    const structureBonus = (hasProjects ? 15 : 5) + (hasMetrics ? 12 : 4) + (hasEducation ? 8 : 3);
    const atsScore = Math.min(98, Math.max(25, Math.round(keywordScore + structureBonus)));

    return {
      atsScore,
      matchedKeywords,
      missingKeywords,
      sectionFeedback: [
        {
          section: 'Technical Skills',
          status: matchedKeywords.length >= 4 ? 'Strong' : 'Needs Work',
          comment:
            matchedKeywords.length >= 4
              ? `Found ${matchedKeywords.length} relevant technical keywords.`
              : 'Add dedicated categorized skills matching the job description.',
        },
        {
          section: 'Projects & Experience',
          status: hasProjects && hasMetrics ? 'Strong' : 'Improvable',
          comment: hasMetrics
            ? 'Good use of action verbs and quantifiable impact.'
            : 'Quantify project outcomes (e.g., latency reduced by 30%, served 500+ users).',
        },
        {
          section: 'Education & Certifications',
          status: hasEducation ? 'Good' : 'Missing Details',
          comment: hasEducation
            ? 'Academic credentials detected cleanly.'
            : 'Include degree, branch, graduation year, and CGPA.',
        },
      ],
      suggestions: [
        missingKeywords.length
          ? `Incorporate missing high-impact keywords naturally into project bullets: ${missingKeywords.slice(0, 4).join(', ')}.`
          : 'Tailor your professional summary specifically to the target role.',
        'Start every project/experience bullet with a strong action verb (Engineered, Architected, Automated, Optimized).',
        'Include measurable metrics (performance gains, test coverage, dataset size, or user impact).',
        'Keep formatting single-column with standard headings so ATS parsers extract every section accurately.',
      ],
      summary: `Estimated ATS Match Score is ${atsScore}% for ${targetRole}. ${matchedKeywords.length} key skills matched; adding ${missingKeywords.slice(0, 3).join(', ') || 'quantified impact'} will boost shortlist chances.`,
      isFallback: true,
    };
  }
};

// 7. Coding Submission AI Evaluation (used for non-JS or general approach review)
const evaluateCodingSubmission = async (question, language, code) => {
  const schema = {
    type: Type.OBJECT,
    properties: {
      passed: { type: Type.BOOLEAN },
      score: { type: Type.NUMBER },
      timeComplexity: { type: Type.STRING },
      spaceComplexity: { type: Type.STRING },
      feedback: { type: Type.STRING },
    },
    required: ['passed', 'score', 'timeComplexity', 'spaceComplexity', 'feedback'],
  };

  const prompt = `Review this ${language} solution for the coding problem "${question.title}".
Problem: ${question.prompt}
Sample Input: ${question.sampleInput}
Expected Output: ${question.sampleOutput}
Student Code:
\`\`\`${language}
${code}
\`\`\`
Check logical correctness, edge cases, and complexity. Return passed (boolean), score (0-100), timeComplexity, spaceComplexity, and concise feedback.`;

  try {
    const data = await callGeminiStructured(prompt, schema);
    return { ...data, isFallback: false };
  } catch {
    const clean = String(code || '').trim();
    const hasLogic = clean.length > 40 && /return|print|cout|console\.log|System\.out/i.test(clean);
    return {
      passed: hasLogic,
      score: hasLogic ? 85 : 30,
      timeComplexity: 'O(n) estimated',
      spaceComplexity: 'O(n) estimated',
      feedback: hasLogic
        ? `Your ${language} solution structure looks solid and includes output/return handling. Verify edge cases like empty input or negative values.`
        : 'Solution appears incomplete. Ensure you implement the core algorithm and return or print the expected output.',
      isFallback: true,
    };
  }
};

module.exports = {
  generateCareerGuidance,
  analyzeSkillGap,
  generateLearningRoadmap,
  generateInterviewQuestions,
  evaluateInterviewAnswer,
  analyzeResumeMatch,
  evaluateCodingSubmission,
  hasValidApiKey,
};

