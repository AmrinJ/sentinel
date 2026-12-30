const API_URL =  "https://sentinel-ktlz.onrender.com/alerts";

export async function getAlerts() {
  const response = await fetch(API_URL);

  if (!response.ok) {
    throw new Error("Failed to fetch alerts");
  }

  return response.json();
}

export async function getAlertById(id: string) {
  const response = await fetch(`${API_URL}/${id}`);

  if (!response.ok) {
    throw new Error("Alert not found");
  }

  return response.json();
}

export async function updateAlertStatus(
  id: string,
  status: string
) {
  const response = await fetch(`${API_URL}/${id}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ status }),
  });

  if (!response.ok) {
    throw new Error("Failed to update alert");
  }

  return response.json();
}

export async function updateAlertAssignee(
  id: string,
  assignedTo: string
) {
  const response = await fetch(`${API_URL}/${id}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ assignedTo }),
  });

  if (!response.ok) {
    throw new Error("Failed to assign alert");
  }

  return response.json();
}
