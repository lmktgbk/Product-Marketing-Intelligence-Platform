/**
 * Pipeline error — thrown by background pipeline steps (extraction, AI
 * generation, export) to record WHICH step failed.
 *
 * The background orchestrator (processProject) reads `step` from this
 * error and stores it in the project's `failedAtStep` column. Any other
 * unexpected error falls back to `background_processing`.
 */
export class PipelineError extends Error {
  /**
   * @param step    identifier of the failing step, e.g. "ai_generation"
   * @param message human-readable reason, stored in `errorMessage`
   */
  constructor(public step: string, message: string) {
    super(message);
    this.name = "PipelineError";
  }
}
