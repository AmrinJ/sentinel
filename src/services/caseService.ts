
const API_URL = "https://sentinel-ktlz.onrender.com/cases";

export interface Case {
  id: string;
  title: string;
  severity: "Critical" | "High" | "Medium" | "Low";
  status: "Open" | "Investigating" | "Resolved";
  analyst: string;
  date: string;
}

// Fetch all cases
export async function getCases(): Promise<Case[]> {
  const response = await fetch(API_URL);

  if (!response.ok) {
    throw new Error("Failed to fetch cases");
  }

  return response.json();
}

// Create a new case
export async function createCase(
  newCase: Omit<Case, "id">
): Promise<Case> {
  const response = await fetch(API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(newCase),
  });

  if (!response.ok) {
    throw new Error("Failed to create case");
  }

  return response.json();
}

// Update case status
export async function updateCaseStatus(
  id: string,
  status: Case["status"]
): Promise<Case> {
  const response = await fetch(`${API_URL}/${id}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ status }),
  });

  if (!response.ok) {
    throw new Error("Failed to update case status");
  }

  return response.json();
}

// Update case analyst
export async function updateCaseAssignee(
  id: string,
  analyst: string
): Promise<Case> {
  const response = await fetch(`${API_URL}/${id}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ analyst }),
  });

  if (!response.ok) {
    throw new Error("Failed to reassign case");
  }

  return response.json();
}
