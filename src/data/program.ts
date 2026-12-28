export type CampusId = "flagstaff" | "tucson";
export type CourseGroup = "prereq" | "core" | "crisis" | "field" | "elective";

export type Course = {
  code: string;
  title: string;
  units: string;
  group: CourseGroup;
  blurb: string;
};

export type Term = { id: string; label: string; codes: string[] };

/** Hall order — not catalog number order. Titles follow the NAU catalog,
 *  EPS offerings list, and department master syllabi. */
export const courses: Course[] = [
  {
    code: "EPS 525",
    title: "Introduction to Statistics",
    units: "3",
    group: "prereq",
    blurb:
      "Program prerequisite, unless an equivalent upper-division statistics course was finished within three years of admission.",
  },
  {
    code: "EPS 592",
    title: "Foundations of Clinical Mental Health Counseling",
    units: "3",
    group: "core",
    blurb:
      "History, settings, credentialing, research, and ethics that frame clinical mental health counseling.",
  },
  {
    code: "EPS 601",
    title: "Theories of Counseling",
    units: "3",
    group: "core",
    blurb:
      "Major counseling theories and how they shape the way you understand a client and a session.",
  },
  {
    code: "EPS 615",
    title: "Lifespan Human Development: Implications for Counseling",
    units: "3",
    group: "core",
    blurb:
      "Development across the lifespan, and what it asks of counseling with children, adults, and families.",
  },
  {
    code: "EPS 660",
    title: "Counseling Processes",
    units: "3",
    group: "core",
    blurb:
      "Core counseling skills with people facing developmental concerns. Includes a practicum component.",
  },
  {
    code: "EPS 670",
    title: "Professional Ethics, Legal Standards, and Responsibilities",
    units: "3",
    group: "core",
    blurb: "Codes, legal duties, and professional responsibility in counseling practice.",
  },
  {
    code: "EPS 690",
    title: "Multicultural Counseling",
    units: "3",
    group: "core",
    blurb:
      "Individual and cultural diversity: identity, family, community, and culturally responsive practice.",
  },
  {
    code: "EPS 620",
    title: "Vocational Counseling and Career Development",
    units: "3",
    group: "core",
    blurb: "Career development across the lifespan and the practice of vocational counseling.",
  },
  {
    code: "EPS 680",
    title: "Assessment and Diagnosis",
    units: "3",
    group: "core",
    blurb: "Clinical assessment and diagnosis for counselors, as titled on the department master syllabus.",
  },
  {
    code: "EPS 688",
    title: "Counseling Assessment",
    units: "3",
    group: "core",
    blurb: "Appraisal methods used in counseling, and how to read results without losing the person.",
  },
  {
    code: "EPS 681",
    title: "Evidence-Based Counseling Techniques",
    units: "3",
    group: "core",
    blurb: "Techniques grounded in research, and how you choose them with a particular client.",
  },
  {
    code: "EPS 661",
    title: "Group Processes",
    units: "3",
    group: "core",
    blurb: "Group dynamics, leadership, and the practice of group counseling.",
  },
  {
    code: "EPS 621",
    title: "Marriage, Family, and Relationship Counseling",
    units: "3",
    group: "core",
    blurb:
      "Major theories of marriage, family, and relationship counseling, including developmental phases of the family.",
  },
  {
    code: "EPS 590",
    title: "Substance-Related and Addictive Disorders",
    units: "3",
    group: "core",
    blurb:
      "Substances and addictive disorders, treatment and prevention choices, and the role of co-occurring concerns.",
  },
  {
    code: "EPS 669",
    title: "Topics in Crisis, Trauma, and Disaster Counseling",
    units: "3",
    group: "crisis",
    blurb: "The required clinical crisis course: response to crisis, trauma, and disaster.",
  },
  {
    code: "EPS 617",
    title: "Counseling Research and Program Evaluation",
    units: "3",
    group: "core",
    blurb: "How counseling research is planned and read, and how programs are evaluated.",
  },
  {
    code: "EPS 619",
    title: "Mental Health Care Systems",
    units: "3",
    group: "core",
    blurb:
      "Where clinical counselors work, how licensure and scope of practice fit, and how systems of care are organized.",
  },
  {
    code: "EPS 692",
    title: "Clinical Mental Health Counseling Practicum",
    units: "3",
    group: "field",
    blurb:
      "Supervised counseling in the campus clinic and the field — individual, relationship, and group work.",
  },
  {
    code: "EPS 694",
    title: "Clinical Mental Health Counseling Internship",
    units: "6",
    group: "field",
    blurb:
      "Post-practicum internship. The degree requires 6 units; the catalog describes 600 clock hours.",
  },
  {
    code: "ELECTIVE",
    title: "Advisor-chosen elective",
    units: "3",
    group: "elective",
    blurb:
      "Three units chosen with your advisor. Park readings and drafts for that course on this shelf.",
  },
];

export const sequences: Record<CampusId, Term[]> = {
  flagstaff: [
    { id: "fs-su1", label: "Summer I", codes: ["EPS 525", "EPS 617", "EPS 620"] },
    { id: "fs-f1", label: "Fall I", codes: ["EPS 592", "EPS 601", "EPS 615", "EPS 680"] },
    { id: "fs-sp1", label: "Spring I", codes: ["EPS 690", "EPS 617", "EPS 688", "EPS 670"] },
    { id: "fs-su2", label: "Summer II", codes: ["EPS 617", "EPS 525", "EPS 620"] },
    { id: "fs-f2", label: "Fall II", codes: ["EPS 621", "EPS 660", "EPS 669", "EPS 681"] },
    { id: "fs-sp2", label: "Spring II", codes: ["EPS 661", "EPS 590", "EPS 692", "EPS 619"] },
    { id: "fs-in", label: "Internship", codes: ["EPS 694"] },
  ],
  tucson: [
    { id: "tu-su0", label: "Summer", codes: ["EPS 525"] },
    { id: "tu-f1", label: "Fall I", codes: ["EPS 592", "EPS 601", "EPS 670"] },
    { id: "tu-sp1", label: "Spring I", codes: ["EPS 615", "EPS 660", "EPS 620"] },
    { id: "tu-su1", label: "Summer I", codes: ["EPS 617", "EPS 688"] },
    { id: "tu-f2", label: "Fall II", codes: ["EPS 680", "EPS 690", "EPS 590"] },
    { id: "tu-sp2", label: "Spring II", codes: ["EPS 661", "EPS 681"] },
    { id: "tu-f3", label: "Fall III", codes: ["EPS 692"] },
    { id: "tu-sp3", label: "Spring III", codes: ["EPS 694"] },
    { id: "tu-su3", label: "Summer III", codes: ["EPS 694", "EPS 669", "EPS 621"] },
  ],
};

export type Pose = {
  code: string;
  x: number;
  z: number;
  rotY: number;
  standX: number;
  standZ: number;
  faceYaw: number;
};

function buildPoses(): Pose[] {
  const leftCount = Math.ceil(courses.length / 2);
  const poses: Pose[] = [];
  courses.forEach((course, index) => {
    const left = index < leftCount;
    const slot = left ? index : index - leftCount;
    const count = left ? leftCount : courses.length - leftCount;
    const z0 = -10.2;
    const z1 = 10.2;
    const z = count === 1 ? 0 : z0 + (slot * (z1 - z0)) / (count - 1);
    const x = left ? -4.25 : 4.25;
    poses.push({
      code: course.code,
      x,
      z,
      rotY: left ? Math.PI / 2 : -Math.PI / 2,
      standX: left ? x + 2.05 : x - 2.05,
      standZ: z,
      faceYaw: left ? Math.PI / 2 : -Math.PI / 2,
    });
  });
  return poses;
}

export const poses: Pose[] = buildPoses();

export const poseByCode: Record<string, Pose> = Object.fromEntries(
  poses.map((pose) => [pose.code, pose]),
);

export function courseByCode(code: string): Course | null {
  return courses.find((course) => course.code === code) ?? null;
}

export function neighbor(code: string, dir: 1 | -1): Course {
  const index = courses.findIndex((course) => course.code === code);
  const next = index < 0 ? 0 : (index + dir + courses.length) % courses.length;
  return courses[next]!;
}

export function termsFor(code: string, campus: CampusId): string[] {
  return sequences[campus].filter((term) => term.codes.includes(code)).map((term) => term.label);
}

export const GROUP_LABEL: Record<CourseGroup, string> = {
  prereq: "Prerequisite",
  core: "Core",
  crisis: "Crisis course",
  field: "Fieldwork",
  elective: "Elective",
};
