import type { DemoState, Task, Priority, TaskStatus, Commitment } from "../types/workorbit";
export const DEMO_TODAY = "2026-12-12";
export const employees = [
  {
    id: "manager",
    name: "Manager",
    role: "Manager" as const,
    email: "manager@workorbit.demo",
    title: "Workspace administrator",
    initials: "MK",
  },
  {
    id: "rahul",
    name: "Rahul",
    role: "Employee" as const,
    email: "rahul@workorbit.demo",
    title: "Product designer",
    initials: "RK",
  },
  {
    id: "priya",
    name: "Priya",
    role: "Employee" as const,
    email: "priya@workorbit.demo",
    title: "Software engineer",
    initials: "PS",
  },
];
const titles = [
  "Redesign the onboarding experience",
  "Finalize Q4 performance report",
  "Review API documentation",
  "Update customer feedback tracker",
  "Prepare product launch checklist",
  "Resolve dashboard loading issues",
  "Design mobile navigation",
  "Audit workspace permissions",
  "Publish release notes",
  "Complete integration testing",
  "Review sprint deliverables",
  "Update design system components",
  "Document project requirements",
  "Optimize task search performance",
  "Prepare stakeholder presentation",
  "Set up analytics reporting",
  "Review notification workflows",
  "Conduct accessibility review",
  "Create team onboarding guide",
  "Finalize workflow automation spec",
  "Update project roadmap",
  "Review customer success metrics",
  "Validate employee task permissions",
  "Complete quality assurance review",
];
export function initialState(): DemoState {
  const tasks: Task[] = titles.map((title, i) => {
    const status: TaskStatus = i < 12 ? "Completed" : i < 19 ? "In Progress" : "Pending";
    const priority: Priority = (["High", "Medium", "Low", "Urgent"] as const)[i % 4] ?? "Medium";
    const deadline =
      i < 12
        ? `2026-12-${String(2 + (i % 9)).padStart(2, "0")}`
        : `2026-12-${String(i < 15 ? 10 : 12 + (i % 6)).padStart(2, "0")}`;
    return {
      id: `WO-${1001 + i}`,
      title,
      description: `Coordinate with the team to ${title.toLowerCase()}. Review the requirements, share progress, and deliver the final outcome for approval.`,
      assignee: i % 2 ? "priya" : "rahul",
      createdAt: `2026-12-${String(1 + (i % 6)).padStart(2, "0")}`,
      deadline,
      priority,
      status,
      ...(status === "Completed" ? { completedAt: `${deadline}T10:00:00` } : {}),
    };
  });
  return {
    version: 1,
    commitments: [],
    tasks,
    employees,
    role: "Manager",
    employeeId: "rahul",
    settings: {
      profileName: "Manager",
      profileEmail: "manager@workorbit.demo",
      workspace: "WorkOrbit Workspace",
      apiUrl: import.meta.env["VITE_API_BASE_URL"] || "http://localhost:8000",
      reminders: true,
      assignments: true,
      completions: true,
      compact: false,
    },
    activities: [
      {
        id: "a1",
        description: "completed “Complete integration testing”",
        actor: "Priya",
        taskId: "WO-1010",
        timestamp: "2026-12-12T10:45:00",
        type: "completed",
      },
      {
        id: "a2",
        description: "updated the priority of “Prepare stakeholder presentation”",
        actor: "Manager",
        taskId: "WO-1015",
        timestamp: "2026-12-12T10:20:00",
        type: "updated",
      },
      {
        id: "a3",
        description: "was assigned “Update project roadmap”",
        actor: "Rahul",
        taskId: "WO-1021",
        timestamp: "2026-12-12T09:50:00",
        type: "assigned",
      },
      {
        id: "a4",
        description: "received a deadline reminder for “Review notification workflows”",
        actor: "Rahul",
        taskId: "WO-1017",
        timestamp: "2026-12-12T09:15:00",
        type: "reminder",
      },
      {
        id: "a5",
        description: "escalated “Document project requirements”",
        actor: "Manager",
        taskId: "WO-1013",
        timestamp: "2026-12-11T16:30:00",
        type: "escalation",
      },
    ],
    notifications: [
      {
        id: "n1",
        title: "A deadline is approaching",
        message: "Review notification workflows is due tomorrow.",
        category: "Reminder",
        timestamp: "2026-12-12T09:15:00",
        read: false,
        recipient: "rahul",
        taskId: "WO-1017",
      },
      {
        id: "n2",
        title: "A task needs your attention",
        message: "Document project requirements is overdue. Follow up with Rahul.",
        category: "Overdue",
        timestamp: "2026-12-12T08:30:00",
        read: false,
        recipient: "manager",
        taskId: "WO-1013",
      },
      {
        id: "n3",
        title: "New task assigned",
        message: "You have been assigned Update project roadmap.",
        category: "Assignment",
        timestamp: "2026-12-12T09:50:00",
        read: false,
        recipient: "rahul",
        taskId: "WO-1021",
      },
      {
        id: "n4",
        title: "Integration testing completed",
        message: "Priya completed Complete integration testing.",
        category: "Completion",
        timestamp: "2026-12-12T10:45:00",
        read: false,
        recipient: "manager",
        taskId: "WO-1010",
      },
      {
        id: "n5",
        title: "Manager escalation",
        message: "Document project requirements requires a follow-up.",
        category: "Escalation",
        timestamp: "2026-12-11T16:30:00",
        read: true,
        recipient: "manager",
        taskId: "WO-1013",
      },
      {
        id: "n6",
        title: "Upcoming commitment",
        message: "Conduct accessibility review is approaching its deadline.",
        category: "Reminder",
        timestamp: "2026-12-11T11:00:00",
        read: true,
        recipient: "priya",
        taskId: "WO-1018",
      },
    ],
  };
}
export const sampleNotes = `Product team sync — December 12, 2026\n\nRahul will prepare the new onboarding wireframes by December 16. This is a high priority for the upcoming launch.\n\nPriya agreed to review the authentication API and share a test report by December 18.\n\nWe also discussed updating the release checklist, but an owner and deadline still need to be confirmed.`;
export function sampleCommitments(): Commitment[] {
  return [
    {
      id: "c1",
      title: "Prepare new onboarding wireframes",
      description:
        "Create and share the updated onboarding wireframes for the upcoming product launch.",
      assignee: "rahul",
      deadline: "2026-12-16",
      priority: "High",
      status: "Pending",
      missing: "",
      review: "Awaiting review",
    },
    {
      id: "c2",
      title: "Review authentication API",
      description:
        "Review the authentication API and share a comprehensive test report with the team.",
      assignee: "priya",
      deadline: "2026-12-18",
      priority: "Medium",
      status: "Pending",
      missing: "",
      review: "Awaiting review",
    },
    {
      id: "c3",
      title: "Update the release checklist",
      description: "Update the release checklist to reflect the upcoming launch requirements.",
      assignee: "",
      deadline: "",
      priority: "Medium",
      status: "Pending",
      missing: "Assignee and deadline need confirmation",
      review: "Awaiting review",
    },
  ];
}
