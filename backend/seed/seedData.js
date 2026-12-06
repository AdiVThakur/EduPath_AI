const path = require('path');
const fs = require('fs');
const dotenv = require('dotenv');

const rootEnvPath = path.resolve(__dirname, '../../.env');
const backendEnvPath = path.resolve(__dirname, '../.env');
if (fs.existsSync(rootEnvPath)) {
  dotenv.config({ path: rootEnvPath });
} else if (fs.existsSync(backendEnvPath)) {
  dotenv.config({ path: backendEnvPath });
} else {
  dotenv.config();
}

const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Question = require('../models/Question');
const Roadmap = require('../models/Roadmap');
const PracticeAttempt = require('../models/PracticeAttempt');
const MockInterview = require('../models/MockInterview');
const ResumeAnalysis = require('../models/ResumeAnalysis');

const QUESTIONS = [
  // ================= APTITUDE (Quantitative & Logical Reasoning) =================
  {
    type: 'aptitude',
    category: 'Quantitative',
    company: 'TCS',
    difficulty: 'Easy',
    title: 'Train Crossing Platform',
    prompt: 'A train 180 meters long is running at a speed of 72 km/hr. In how many seconds will it cross a platform 220 meters long?',
    options: ['15 seconds', '18 seconds', '20 seconds', '24 seconds'],
    correctOptionIndex: 2,
    explanation: 'Speed = 72 * (5/18) = 20 m/s. Total distance = 180 + 220 = 400 m. Time = 400 / 20 = 20 seconds.',
  },
  {
    type: 'aptitude',
    category: 'Quantitative',
    company: 'Infosys',
    difficulty: 'Medium',
    title: 'Work & Time Collaboration',
    prompt: 'A can complete a project in 12 days and B can complete the same project in 18 days. They work together for 4 days, after which A leaves. How many more days will B take to finish the remaining work?',
    options: ['6 days', '8 days', '10 days', '5 days'],
    correctOptionIndex: 1,
    explanation: 'Combined 1-day work = 1/12 + 1/18 = 5/36. In 4 days they finish 20/36 = 5/9. Remaining = 4/9. B takes (4/9) / (1/18) = 8 days.',
  },
  {
    type: 'aptitude',
    category: 'Quantitative',
    company: 'Wipro',
    difficulty: 'Easy',
    title: 'Profit Percentage Calculation',
    prompt: 'A vendor buys 20 laptops at a total cost of $8,000 and sells 16 of them for the same $8,000. What is the profit percentage?',
    options: ['20%', '25%', '30%', '15%'],
    correctOptionIndex: 1,
    explanation: 'Cost per laptop = $400. Selling price per laptop = 8000 / 16 = $500. Profit = (100 / 400) * 100 = 25%.',
  },
  {
    type: 'aptitude',
    category: 'Logical Reasoning',
    company: 'Accenture',
    difficulty: 'Medium',
    title: 'Number Series Pattern',
    prompt: 'Find the missing number in the series: 3, 7, 16, 35, 74, ?',
    options: ['148', '153', '151', '149'],
    correctOptionIndex: 1,
    explanation: 'Pattern: 3*2+1=7, 7*2+2=16, 16*2+3=35, 35*2+4=74, 74*2+5=153.',
  },
  {
    type: 'aptitude',
    category: 'Logical Reasoning',
    company: 'Cognizant',
    difficulty: 'Medium',
    title: 'Probability of Dice Sum',
    prompt: 'Two fair six-sided dice are thrown simultaneously. What is the probability of getting a sum greater than 9?',
    options: ['1/6', '1/9', '5/36', '1/12'],
    correctOptionIndex: 0,
    explanation: 'Favorable outcomes for sum > 9: (4,6),(5,5),(6,4),(5,6),(6,5),(6,6) = 6 out of 36 = 1/6.',
  },
  {
    type: 'aptitude',
    category: 'Quantitative',
    company: 'TCS',
    difficulty: 'Medium',
    title: 'Compound Interest Difference',
    prompt: 'The difference between Compound Interest and Simple Interest on a sum at 10% per annum for 2 years is $50. What is the principal sum?',
    options: ['$4,500', '$5,000', '$5,500', '$6,000'],
    correctOptionIndex: 1,
    explanation: 'For 2 years, CI - SI = P * (R/100)^2 => 50 = P * (0.1)^2 => P = 50 / 0.01 = $5,000.',
  },

  // ================= TECHNICAL MCQs (DSA, DBMS, OS, CN, Web Dev) =================
  {
    type: 'technical',
    category: 'DSA',
    company: 'TCS',
    difficulty: 'Easy',
    title: 'Stack Application',
    prompt: 'Which data structure is primarily used to convert an infix expression to a postfix expression and evaluate it?',
    options: ['Queue', 'Stack', 'Binary Heap', 'Adjacency Matrix'],
    correctOptionIndex: 1,
    explanation: 'Stacks follow LIFO order, making them ideal for operator precedence handling in infix-to-postfix conversion and evaluation.',
  },
  {
    type: 'technical',
    category: 'DSA',
    company: 'Infosys',
    difficulty: 'Medium',
    title: 'Sorting Stability & Complexity',
    prompt: 'Which sorting algorithm guarantees O(n log n) worst-case time complexity and is also stable?',
    options: ['Quick Sort', 'Heap Sort', 'Merge Sort', 'Selection Sort'],
    correctOptionIndex: 2,
    explanation: 'Merge Sort has O(n log n) worst-case time complexity and preserves relative order of equal elements (stable).',
  },
  {
    type: 'technical',
    category: 'DBMS',
    company: 'Accenture',
    difficulty: 'Medium',
    title: 'Database Normalization',
    prompt: 'A relation is in Third Normal Form (3NF) if it is in 2NF and has no:',
    options: [
      'Partial functional dependencies',
      'Transitive dependencies of non-prime attributes on a candidate key',
      'Multivalued attributes',
      'Foreign keys',
    ],
    correctOptionIndex: 1,
    explanation: '2NF eliminates partial dependencies; 3NF eliminates transitive dependencies of non-prime attributes on candidate keys.',
  },
  {
    type: 'technical',
    category: 'OS',
    company: 'Wipro',
    difficulty: 'Medium',
    title: 'Deadlock Necessary Conditions',
    prompt: 'Which of the following is NOT one of Coffman’s four necessary conditions for a deadlock?',
    options: ['Mutual Exclusion', 'Hold and Wait', 'Preemption Allowed', 'Circular Wait'],
    correctOptionIndex: 2,
    explanation: 'The 4 Coffman conditions are Mutual Exclusion, Hold and Wait, No Preemption, and Circular Wait.',
  },
  {
    type: 'technical',
    category: 'CN',
    company: 'Cognizant',
    difficulty: 'Easy',
    title: 'OSI Transport Layer',
    prompt: 'Which protocol operates at the Transport Layer and provides connection-oriented, reliable byte-stream delivery?',
    options: ['UDP', 'IP', 'TCP', 'ARP'],
    correctOptionIndex: 2,
    explanation: 'TCP (Transmission Control Protocol) provides reliable, ordered, connection-oriented transport with flow and congestion control.',
  },
  {
    type: 'technical',
    category: 'Web Dev',
    company: 'Accenture',
    difficulty: 'Medium',
    title: 'React Virtual DOM & Keys',
    prompt: 'Why does React require a unique, stable "key" prop when rendering lists of elements?',
    options: [
      'To encrypt props passed to child components',
      'To help React’s reconciliation algorithm identify which items changed, were added, or removed',
      'To automatically sort array items alphabetically',
      'To prevent CSS styles from leaking',
    ],
    correctOptionIndex: 1,
    explanation: 'Keys give elements a stable identity during React reconciliation so DOM updates remain minimal and state stays synced.',
  },
  {
    type: 'technical',
    category: 'Web Dev',
    company: 'Infosys',
    difficulty: 'Medium',
    title: 'REST API Idempotency',
    prompt: 'Which HTTP method is designed to be non-idempotent (repeating the exact request typically creates multiple resources)?',
    options: ['GET', 'PUT', 'DELETE', 'POST'],
    correctOptionIndex: 3,
    explanation: 'GET, PUT, and DELETE are idempotent by specification, whereas repeated POST calls generally create new resources.',
  },

  // ================= CODING QUESTIONS =================
  {
    type: 'coding',
    category: 'Arrays & Hashing',
    company: 'TCS',
    difficulty: 'Easy',
    title: 'Two Sum Indices',
    prompt: 'Given a JSON string input containing an object {"nums": number[], "target": number}, return the JSON array string of the two indices whose values add up to target. Assume exactly one valid solution exists.',
    constraints: '2 <= nums.length <= 10^4, -10^9 <= nums[i] <= 10^9. Aim for O(n) time.',
    sampleInput: '{"nums":[2,7,11,15],"target":9}',
    sampleOutput: '[0,1]',
    hints: [
      'Use a hash map (JavaScript Object or Map) to store value -> index as you iterate.',
      'Check if (target - nums[i]) already exists in the map before inserting nums[i].',
    ],
    starterCode: {
      javascript: `function solve(input) {\n  const { nums, target } = JSON.parse(input);\n  const seen = new Map();\n  for (let i = 0; i < nums.length; i++) {\n    const complement = target - nums[i];\n    if (seen.has(complement)) {\n      return JSON.stringify([seen.get(complement), i]);\n    }\n    seen.set(nums[i], i);\n  }\n  return JSON.stringify([]);\n}`,
      python: `def two_sum(nums, target):\n    seen = {}\n    for i, num in enumerate(nums):\n        comp = target - num\n        if comp in seen:\n            return [seen[comp], i]\n        seen[num] = i\n    return []`,
      cpp: `#include <vector>\n#include <unordered_map>\nusing namespace std;\n\nvector<int> twoSum(vector<int>& nums, int target) {\n    unordered_map<int, int> seen;\n    for (int i = 0; i < nums.size(); i++) {\n        int comp = target - nums[i];\n        if (seen.count(comp)) return {seen[comp], i};\n        seen[nums[i]] = i;\n    }\n    return {};\n}`,
      java: `import java.util.*;\nclass Solution {\n    public int[] twoSum(int[] nums, int target) {\n        Map<Integer, Integer> map = new HashMap<>();\n        for (int i = 0; i < nums.length; i++) {\n            int comp = target - nums[i];\n            if (map.containsKey(comp)) return new int[]{map.get(comp), i};\n            map.put(nums[i], i);\n        }\n        return new int[]{};\n    }\n}`,
    },
    testCases: [
      { input: '{"nums":[2,7,11,15],"target":9}', expectedOutput: '[0,1]' },
      { input: '{"nums":[3,2,4],"target":6}', expectedOutput: '[1,2]' },
      { input: '{"nums":[3,3],"target":6}', expectedOutput: '[0,1]' },
    ],
    solutionApproach: 'Single-pass Hash Map achieving O(n) time and O(n) auxiliary space.',
  },
  {
    type: 'coding',
    category: 'Strings & Stacks',
    company: 'Infosys',
    difficulty: 'Easy',
    title: 'Valid Parentheses',
    prompt: 'Given a string containing just the characters "(", ")", "{", "}", "[" and "]", return "true" if the input string has valid balanced brackets, or "false" otherwise.',
    constraints: '1 <= s.length <= 10^4. Open brackets must be closed by the same type and in the correct order.',
    sampleInput: '({[]})',
    sampleOutput: 'true',
    hints: [
      'Push expected closing brackets onto a stack when encountering opening brackets.',
      'When seeing a closing bracket, check if the stack top matches.',
    ],
    starterCode: {
      javascript: `function solve(input) {\n  const s = input.trim();\n  const stack = [];\n  const pairs = { ')': '(', '}': '{', ']': '[' };\n  for (const ch of s) {\n    if (ch === '(' || ch === '{' || ch === '[') {\n      stack.push(ch);\n    } else if (stack.pop() !== pairs[ch]) {\n      return 'false';\n    }\n  }\n  return stack.length === 0 ? 'true' : 'false';\n}`,
      python: `def is_valid(s: str) -> bool:\n    stack = []\n    pairs = {')': '(', '}': '{', ']': '['}\n    for ch in s:\n        if ch in '({[':\n            stack.append(ch)\n        elif not stack or stack.pop() != pairs.get(ch):\n            return False\n    return len(stack) == 0`,
      cpp: `bool isValid(string s) {\n    stack<char> st;\n    for (char c : s) {\n        if (c == '(' || c == '{' || c == '[') st.push(c);\n        else {\n            if (st.empty()) return false;\n            if ((c == ')' && st.top() != '(') || (c == '}' && st.top() != '{') || (c == ']' && st.top() != '[')) return false;\n            st.pop();\n        }\n    }\n    return st.empty();\n}`,
      java: `boolean isValid(String s) {\n    Stack<Character> st = new Stack<>();\n    for (char c : s.toCharArray()) {\n        if (c == '(') st.push(')');\n        else if (c == '{') st.push('}');\n        else if (c == '[') st.push(']');\n        else if (st.isEmpty() || st.pop() != c) return false;\n    }\n    return st.isEmpty();\n}`,
    },
    testCases: [
      { input: '({[]})', expectedOutput: 'true' },
      { input: '()[]{}', expectedOutput: 'true' },
      { input: '(]', expectedOutput: 'false' },
    ],
    solutionApproach: 'Use a stack to track open brackets in O(n) time and O(n) space.',
  },
  {
    type: 'coding',
    category: 'Algorithms',
    company: 'Wipro',
    difficulty: 'Medium',
    title: 'Maximum Subarray Sum (Kadane)',
    prompt: 'Given a JSON array of integers (e.g. "[-2,1,-3,4,-1,2,1,-5,4]"), find the contiguous subarray with the largest sum and return that maximum sum as a string.',
    constraints: '1 <= nums.length <= 10^5. Aim for O(n) time and O(1) space.',
    sampleInput: '[-2,1,-3,4,-1,2,1,-5,4]',
    sampleOutput: '6',
    hints: [
      'At each element, decide whether to extend the current subarray or start fresh at the current element.',
      'Track both currentMax and globalMax.',
    ],
    starterCode: {
      javascript: `function solve(input) {\n  const nums = JSON.parse(input);\n  let current = nums[0];\n  let best = nums[0];\n  for (let i = 1; i < nums.length; i++) {\n    current = Math.max(nums[i], current + nums[i]);\n    best = Math.max(best, current);\n  }\n  return String(best);\n}`,
      python: `def max_subarray(nums):\n    cur = best = nums[0]\n    for x in nums[1:]:\n        cur = max(x, cur + x)\n        best = max(best, cur)\n    return best`,
      cpp: `int maxSubArray(vector<int>& nums) {\n    int cur = nums[0], best = nums[0];\n    for (int i = 1; i < nums.size(); i++) {\n        cur = max(nums[i], cur + nums[i]);\n        best = max(best, cur);\n    }\n    return best;\n}`,
      java: `int maxSubArray(int[] nums) {\n    int cur = nums[0], best = nums[0];\n    for (int i = 1; i < nums.length; i++) {\n        cur = Math.max(nums[i], cur + nums[i]);\n        best = Math.max(best, cur);\n    }\n    return best;\n}`,
    },
    testCases: [
      { input: '[-2,1,-3,4,-1,2,1,-5,4]', expectedOutput: '6' },
      { input: '[1]', expectedOutput: '1' },
      { input: '[5,4,-1,7,8]', expectedOutput: '23' },
    ],
    solutionApproach: 'Kadane’s Algorithm runs in O(n) time and O(1) extra space.',
  },
  {
    type: 'coding',
    category: 'Strings',
    company: 'Cognizant',
    difficulty: 'Easy',
    title: 'Palindrome Check (Alphanumeric)',
    prompt: 'Given a string input, consider only alphanumeric characters and ignore cases. Return "true" if it is a palindrome, otherwise "false".',
    constraints: '1 <= s.length <= 2 * 10^5.',
    sampleInput: 'A man, a plan, a canal: Panama',
    sampleOutput: 'true',
    hints: [
      'Normalize by removing non-alphanumeric characters and converting to lowercase.',
      'Use two pointers from left and right moving inward.',
    ],
    starterCode: {
      javascript: `function solve(input) {\n  const cleaned = input.toLowerCase().replace(/[^a-z0-9]/g, '');\n  let l = 0, r = cleaned.length - 1;\n  while (l < r) {\n    if (cleaned[l] !== cleaned[r]) return 'false';\n    l++;\n    r--;\n  }\n  return 'true';\n}`,
      python: `def is_palindrome(s: str) -> bool:\n    cleaned = ''.join(ch.lower() for ch in s if ch.isalnum())\n    return cleaned == cleaned[::-1]`,
      cpp: `bool isPalindrome(string s) {\n    int l = 0, r = s.size() - 1;\n    while (l < r) {\n        while (l < r && !isalnum(s[l])) l++;\n        while (l < r && !isalnum(s[r])) r--;\n        if (tolower(s[l++]) != tolower(s[r--])) return false;\n    }\n    return true;\n}`,
      java: `boolean isPalindrome(String s) {\n    int l = 0, r = s.length() - 1;\n    while (l < r) {\n        while (l < r && !Character.isLetterOrDigit(s.charAt(l))) l++;\n        while (l < r && !Character.isLetterOrDigit(s.charAt(r))) r--;\n        if (Character.toLowerCase(s.charAt(l++)) != Character.toLowerCase(s.charAt(r--))) return false;\n    }\n    return true;\n}`,
    },
    testCases: [
      { input: 'A man, a plan, a canal: Panama', expectedOutput: 'true' },
      { input: 'race a car', expectedOutput: 'false' },
      { input: ' ', expectedOutput: 'true' },
    ],
    solutionApproach: 'Two-pointer scan in O(n) time.',
  },

  // ================= HR INTERVIEW QUESTIONS =================
  {
    type: 'hr',
    category: 'Behavioral',
    company: 'TCS',
    difficulty: 'Easy',
    title: 'Tell Me About Yourself',
    prompt: 'Tell me about yourself and why you are interested in starting your career with our engineering team.',
    idealAnswer: 'I am a final-year B.Tech Computer Science student with a strong foundation in full-stack web development and core CS concepts like DSA and DBMS. Over the past year, I built end-to-end applications using React, Node.js, and MongoDB, and solved over 150 algorithmic problems. I am excited to join a large-scale engineering organization where I can contribute to production systems, learn from experienced mentors, and grow into a reliable software engineer.',
    keyPoints: [
      'Present-Past-Future structure (current academics, key projects/skills, future goal)',
      'Keep it crisp (60-90 seconds)',
      'Connect your skills directly to the company’s tech & culture',
    ],
  },
  {
    type: 'hr',
    category: 'Behavioral',
    company: 'Infosys',
    difficulty: 'Medium',
    title: 'Handling Team Conflict or Disagreement',
    prompt: 'Describe a situation where you disagreed with a teammate during a project. How did you resolve it?',
    idealAnswer: 'During a semester project, a teammate and I disagreed on whether to use SQL or NoSQL for our backend. Instead of arguing preferences, I proposed listing our data access patterns, schema flexibility needs, and query complexity side-by-side. After reviewing the criteria together, we agreed on MongoDB for rapid iteration with clear validation rules, and delivered the milestone two days ahead of schedule.',
    keyPoints: [
      'Use STAR format (Situation, Task, Action, Result)',
      'Focus on objective criteria rather than personal ego',
      'Highlight positive collaboration outcome',
    ],
  },
  {
    type: 'hr',
    category: 'Behavioral',
    company: 'Accenture',
    difficulty: 'Easy',
    title: 'Biggest Technical Challenge & Learning',
    prompt: 'What is the toughest bug or technical challenge you faced in your academic projects, and how did you overcome it?',
    idealAnswer: 'While building an analytics dashboard, API latency spiked above 3 seconds as dataset size grew. I profiled the endpoint, noticed repeated unindexed queries and N+1 database calls, added compound MongoDB indexes, and consolidated aggregations. Latency dropped to under 180ms, teaching me the value of profiling before optimizing.',
    keyPoints: [
      'Explain root-cause debugging methodically',
      'Mention measurable improvement (e.g., latency drop)',
      'Show ownership and continuous learning mindset',
    ],
  },
  {
    type: 'hr',
    category: 'Behavioral',
    company: 'Wipro',
    difficulty: 'Easy',
    title: 'Adaptability & Learning New Tech',
    prompt: 'Are you comfortable relocating or learning an unfamiliar technology stack if a client project requires it?',
    idealAnswer: 'Yes, completely. In technology, stacks evolve rapidly and adaptability is essential. In my previous projects, I picked up new tools like Docker and Tailwind CSS within a week by reading official documentation and building small prototypes. I view unfamiliar stacks and new locations as opportunities to broaden my engineering versatility.',
    keyPoints: [
      'Demonstrate flexibility and enthusiasm',
      'Back up adaptability with a past example of fast self-learning',
    ],
  },
];

const seedDatabase = async () => {
  try {
    await connectDB();
    console.log('Connected to MongoDB for seeding...');

    // Clear existing questions and re-seed cleanly
    await Question.deleteMany({});
    const insertedQuestions = await Question.insertMany(QUESTIONS);
    console.log(`Seeded ${insertedQuestions.length} placement preparation questions.`);

    // Seed Demo Admin & Demo Students if not already present
    let admin = await User.findOne({ email: 'admin@edupath.ai' });
    if (!admin) {
      admin = await User.create({
        fullName: 'Placement Coordinator',
        email: 'admin@edupath.ai',
        password: 'Admin@123',
        role: 'admin',
        degree: 'Administration',
        branch: 'Training & Placement Cell',
        cgpa: 9.0,
        passingYear: 2026,
        targetRole: 'Placement Analytics',
      });
      console.log('Created Demo Admin: admin@edupath.ai / Admin@123');
    }

    let demoStudent = await User.findOne({ email: 'student@edupath.ai' });
    if (!demoStudent) {
      demoStudent = await User.create({
        fullName: 'Alex Rivera',
        email: 'student@edupath.ai',
        password: 'Student@123',
        role: 'student',
        degree: 'B.Tech',
        branch: 'Computer Science & Engineering',
        cgpa: 8.4,
        passingYear: 2026,
        skills: ['JavaScript', 'React', 'Node.js', 'MongoDB', 'HTML/CSS', 'Git', 'SQL'],
        certifications: ['Meta Front-End Developer', 'MongoDB Basics'],
        targetRole: 'Full Stack Developer',
        careerAspirations: 'Join a product-driven engineering team building scalable SaaS web platforms.',
        baselineAssessment: {
          completed: true,
          score: 80,
          breakdown: {
            fundamentals: 100,
            problemSolving: 67,
            systemDesign: 50,
            communication: 100,
          },
          completedAt: new Date(),
        },
      });

      // Seed initial Roadmap, Practice Attempts, Mock Interview, and Resume Analysis for Demo Student
      const roadmap = new Roadmap({
        user: demoStudent._id,
        targetRole: 'Full Stack Developer',
        title: 'Full Stack Developer Placement Mastery Roadmap',
        overview: 'Structured 8-week roadmap focusing on TypeScript, System Design, Docker, and DSA.',
        estimatedWeeks: 8,
        phases: [
          {
            phaseNumber: 1,
            title: 'Phase 1: Core DSA & TypeScript Foundations',
            duration: 'Weeks 1 - 3',
            weeklyGoals: ['Complete 20 array & hash map problems', 'Migrate a React module to TypeScript'],
            milestones: [
              {
                title: 'Master Arrays, Hashing & Two Pointers',
                description: 'Solve core placement patterns with optimal O(n) solutions.',
                topics: ['Hash Maps', 'Sliding Window', 'Two Pointers'],
                resources: [{ title: 'NeetCode Roadmap', type: 'Practice', url: 'https://neetcode.io/' }],
                completed: true,
                completedAt: new Date(),
              },
              {
                title: 'TypeScript Strict Typing for React & Node',
                description: 'Learn interfaces, generics, and type narrowing for full-stack apps.',
                topics: ['Generics', 'Discriminated Unions', 'API Types'],
                resources: [{ title: 'TypeScript Handbook', type: 'Docs', url: 'https://www.typescriptlang.org/docs/' }],
                completed: true,
                completedAt: new Date(),
              },
            ],
          },
          {
            phaseNumber: 2,
            title: 'Phase 2: Backend Scalability & Cloud Deployment',
            duration: 'Weeks 4 - 6',
            weeklyGoals: ['Containerize MERN app with Docker', 'Implement Redis caching'],
            milestones: [
              {
                title: 'Containerize Services with Docker',
                description: 'Write multi-stage Dockerfiles and docker-compose setups.',
                topics: ['Dockerfiles', 'Compose', 'Environment Management'],
                resources: [{ title: 'Docker Getting Started', type: 'Docs', url: 'https://docs.docker.com/get-started/' }],
                completed: false,
              },
              {
                title: 'System Design & Caching Basics',
                description: 'Understand load balancing, rate limiting, and database indexing.',
                topics: ['Indexing', 'Redis Caching', 'REST Scalability'],
                resources: [{ title: 'System Design Primer', type: 'Guide', url: 'https://github.com/donnemartin/system-design-primer' }],
                completed: false,
              },
            ],
          },
        ],
      });
      roadmap.recalculateProgress();
      await roadmap.save();

      await PracticeAttempt.insertMany([
        {
          user: demoStudent._id,
          mode: 'aptitude',
          company: 'TCS',
          category: 'Quantitative',
          totalQuestions: 5,
          correctCount: 4,
          scorePercentage: 80,
          durationSeconds: 240,
        },
        {
          user: demoStudent._id,
          mode: 'technical',
          company: 'Infosys',
          category: 'DSA & Web Dev',
          totalQuestions: 5,
          correctCount: 4,
          scorePercentage: 80,
          durationSeconds: 195,
        },
        {
          user: demoStudent._id,
          mode: 'coding',
          company: 'TCS',
          category: 'Arrays & Hashing',
          totalQuestions: 1,
          correctCount: 1,
          scorePercentage: 100,
          durationSeconds: 420,
        },
      ]);

      await MockInterview.create({
        user: demoStudent._id,
        targetRole: 'Full Stack Developer',
        difficulty: 'Entry-Level',
        status: 'completed',
        overallScore: 8.2,
        overallSummary: 'Strong clarity on MERN architecture and JWT auth. Practice quantifying system scalability trade-offs.',
        questions: [
          {
            index: 1,
            type: 'Technical',
            question: 'How does JWT authentication work in a MERN application?',
            userAnswer: 'JWT creates a signed token containing user claims after login, sent via Authorization Bearer headers and verified statelessly on protected routes.',
            score: 8.5,
            fluencyCheck: 'Clear & Well-Articulated',
            feedback: 'Concise and accurate explanation of stateless token verification.',
            strengths: ['Clear flow', 'Accurate security terminology'],
            improvements: ['Mention token expiry and refresh token rotation'],
            answeredAt: new Date(),
          },
        ],
      });

      await ResumeAnalysis.create({
        user: demoStudent._id,
        fileName: 'Demo_Resume_FullStack.pdf',
        targetRole: 'Full Stack Developer',
        atsScore: 78,
        matchedKeywords: ['JavaScript', 'React', 'Node.js', 'MongoDB', 'SQL', 'Git'],
        missingKeywords: ['TypeScript', 'Docker', 'Automated Testing', 'CI/CD'],
        sectionFeedback: [
          { section: 'Technical Skills', status: 'Strong', comment: 'Core MERN stack keywords well highlighted.' },
          { section: 'Projects', status: 'Improvable', comment: 'Add latency or user impact metrics to bullet points.' },
        ],
        suggestions: [
          'Add TypeScript and Docker to a hands-on project and list them in Skills.',
          'Quantify performance improvements in project descriptions.',
        ],
        summary: 'Strong entry-level MERN resume (78% ATS Match). Closing TypeScript and Docker gaps will raise alignment above 88%.',
      });

      console.log('Created Demo Student: student@edupath.ai / Student@123');
    }

    // Seed two additional cohort students for rich Admin Cohort Analytics
    const extraStudents = [
      {
        fullName: 'Maya Chen',
        email: 'maya.cohort@edupath.ai',
        password: 'Student@123',
        branch: 'Information Technology',
        cgpa: 8.9,
        passingYear: 2026,
        skills: ['Python', 'SQL', 'Pandas', 'Machine Learning', 'Scikit-Learn'],
        targetRole: 'Data Scientist',
        baselineScore: 85,
      },
      {
        fullName: 'Jordan Patel',
        email: 'jordan.cohort@edupath.ai',
        password: 'Student@123',
        branch: 'Electronics & Communication',
        cgpa: 7.4,
        passingYear: 2026,
        skills: ['C++', 'Java', 'HTML/CSS'],
        targetRole: 'Software Development Engineer',
        baselineScore: 55,
      },
    ];

    for (const s of extraStudents) {
      const exists = await User.findOne({ email: s.email });
      if (!exists) {
        const created = await User.create({
          fullName: s.fullName,
          email: s.email,
          password: s.password,
          role: 'student',
          degree: 'B.Tech',
          branch: s.branch,
          cgpa: s.cgpa,
          passingYear: s.passingYear,
          skills: s.skills,
          targetRole: s.targetRole,
          baselineAssessment: {
            completed: true,
            score: s.baselineScore,
            breakdown: {
              fundamentals: s.baselineScore,
              problemSolving: s.baselineScore,
              systemDesign: Math.max(40, s.baselineScore - 15),
              communication: 80,
            },
            completedAt: new Date(),
          },
        });

        await PracticeAttempt.create({
          user: created._id,
          mode: 'aptitude',
          company: 'Infosys',
          category: 'Quantitative',
          totalQuestions: 5,
          correctCount: s.baselineScore > 70 ? 4 : 2,
          scorePercentage: s.baselineScore > 70 ? 80 : 40,
          durationSeconds: 210,
        });
      }
    }

    console.log('Database seeding completed successfully.');
    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('Seed Error:', error);
    process.exit(1);
  }
};

seedDatabase();

