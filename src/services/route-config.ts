import { z } from "zod";
export const taskSearchSchema = z.object({
  q: z.string().optional(),
  employee: z.string().optional(),
  priority: z.string().optional(),
  status: z.string().optional(),
  deadline: z.string().optional(),
  page: z.number().optional(),
  sort: z.string().optional(),
});
export const sectionSearchSchema = z.object({
  filter: z.string().optional(),
  q: z.string().optional(),
});
export function pageHead(title: string, description: string) {
  return {
    meta: [
      { title: `${title} · WorkOrbit` },
      { name: "description", content: description },
      { property: "og:title", content: `${title} · WorkOrbit` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  };
}
