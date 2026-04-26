export const SafeQBChannel = "safeqb-live-events";

function publish(type: string, payload: unknown) {
  if (typeof window === "undefined" || typeof BroadcastChannel === "undefined") return;
  const channel = new BroadcastChannel(SafeQBChannel);
  channel.postMessage({ type, payload });
  channel.close();
}

export function publishLiveEvent(event: unknown) {
  publish("NEW_EVENT", event);
}

export function publishSimulationStarted(payload: unknown) {
  publish("SIMULATION_STARTED", payload);
}

export function publishSimulationFinished(payload: unknown) {
  publish("SIMULATION_FINISHED", payload);
}
