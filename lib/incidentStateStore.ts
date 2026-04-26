interface IncidentState {
  dismissedIncidentIds: string[];
}

let state: IncidentState = { dismissedIncidentIds: [] };

export async function getIncidentState(): Promise<IncidentState> {
  return { dismissedIncidentIds: [...state.dismissedIncidentIds] };
}

export async function dismissIncidentIds(ids: string[]) {
  state = { dismissedIncidentIds: [...new Set([...state.dismissedIncidentIds, ...ids])] };
  return getIncidentState();
}

export async function clearIncidentState() {
  state = { dismissedIncidentIds: [] };
}
