export const STANDARD_CATEGORIES = [
  { id: "data-analytics", name: "Data & Analytics" },
  { id: "software-development", name: "Software Development" },
  { id: "cloud-devops", name: "Cloud & DevOps" },
  { id: "cybersecurity", name: "Cybersecurity" },
  { id: "it-support", name: "IT Support & Service Desk" },
  { id: "infrastructure", name: "Infrastructure & Networking" },
  { id: "business-analysis", name: "Business Analysis" },
  { id: "project-management", name: "Project Management" },
  { id: "product-management", name: "Product Management" },
  { id: "marketing", name: "Marketing" },
  { id: "finance-accounting", name: "Finance & Accounting" },
  { id: "engineering", name: "Engineering" },
  { id: "operations", name: "Operations" },
  { id: "other", name: "Other / Unclassified" },
] as const;

export type CategoryId = (typeof STANDARD_CATEGORIES)[number]["id"];

const CATEGORY_RULES: Array<{ id: CategoryId; name: string; pattern: RegExp }> = [
  {
    id: "cybersecurity",
    name: "Cybersecurity",
    pattern: /\b(cyber\s*security|soc\s*analyst|infosec|penetration\s*test|siem|security\s*analyst)\b/i,
  },
  {
    id: "cloud-devops",
    name: "Cloud & DevOps",
    pattern: /\b(devops|sre|site\s*reliability|cloud\s*engineer|kubernetes|terraform|aws\s*engineer|azure\s*engineer)\b/i,
  },
  {
    id: "data-analytics",
    name: "Data & Analytics",
    pattern: /\b(data\s*analyst|data\s*engineer|data\s*scientist|business\s*intelligence|bi\s*analyst|power\s*bi|tableau|analytics\s*engineer|sql\s*developer|machine\s*learning)\b/i,
  },
  {
    id: "business-analysis",
    name: "Business Analysis",
    pattern: /\b(business\s*analyst|systems\s*analyst|functional\s*analyst)\b/i,
  },
  {
    id: "software-development",
    name: "Software Development",
    pattern: /\b(software\s*engineer|software\s*developer|full\s*stack|frontend|backend|python\s*developer|java\s*developer|react|node\.?js|typescript)\b/i,
  },
  {
    id: "it-support",
    name: "IT Support & Service Desk",
    pattern: /\b(it\s*support|service\s*desk|help\s*desk|1st\s*line|2nd\s*line|desktop\s*support)\b/i,
  },
  {
    id: "infrastructure",
    name: "Infrastructure & Networking",
    pattern: /\b(infrastructure\s*engineer|network\s*engineer|sysadmin|system\s*administrator)\b/i,
  },
  {
    id: "project-management",
    name: "Project Management",
    pattern: /\b(project\s*manager|scrum\s*master|delivery\s*manager|programme\s*manager|pmo)\b/i,
  },
  {
    id: "product-management",
    name: "Product Management",
    pattern: /\b(product\s*manager|product\s*owner|head\s*of\s*product)\b/i,
  },
  {
    id: "finance-accounting",
    name: "Finance & Accounting",
    pattern: /\b(accountant|finance\s*manager|financial\s*analyst|audit|bookkeeper)\b/i,
  },
  {
    id: "marketing",
    name: "Marketing",
    pattern: /\b(marketing|seo|growth\s*manager|content\s*strategist|ppc)\b/i,
  },
  {
    id: "operations",
    name: "Operations",
    pattern: /\b(operations\s*manager|supply\s*chain|logistics|coo)\b/i,
  },
  {
    id: "engineering",
    name: "Engineering",
    pattern: /\b(mechanical\s*engineer|electrical\s*engineer|civil\s*engineer)\b/i,
  },
];

export function classifyCategory(title: string, description = ""): {
  categoryId: CategoryId;
  categoryName: string;
} {
  const titleMatch = CATEGORY_RULES.find((r) => r.pattern.test(title));
  if (titleMatch) return { categoryId: titleMatch.id, categoryName: titleMatch.name };

  const descMatch = CATEGORY_RULES.find((r) => r.pattern.test(description.slice(0, 1200)));
  if (descMatch) return { categoryId: descMatch.id, categoryName: descMatch.name };

  return { categoryId: "other", categoryName: "Other / Unclassified" };
}
