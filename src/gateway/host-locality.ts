import net from "node:net";
import path from "node:path";
import { resolveStateDir } from "../config/state-dir.js";
import { requestJsonlSocket } from "../infra/jsonl-socket.js";

export const HOST_LOCALITY_SOCKET_PATH = path.join(
  resolveStateDir(),
  "host-locality",
  "check.sock",
);

export async function isCurrentHostAddress(ip: string, signal: AbortSignal): Promise<boolean> {
  if (net.isIP(ip) === 0) {
    return false;
  }
  try {
    return (
      (await requestJsonlSocket<boolean>({
        socketPath: HOST_LOCALITY_SOCKET_PATH,
        requestLine: JSON.stringify(ip),
        timeoutMs: 750,
        maxResponseLineBytes: 8,
        signal,
        accept: (message) => message === true,
      })) === true
    );
  } catch {
    return false;
  }
}
