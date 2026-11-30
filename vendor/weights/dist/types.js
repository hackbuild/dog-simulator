/**
 * The weight store's contract: a weight reference, progress, options, the
 * store's methods, the download rows a page lists, and the error kinds.
 */
/** The error the store throws, with a `code` of "http", "sha256", "quota", "abort" or "range". */
export class WeightError extends Error {
    code;
    constructor(code, message) {
        super(message);
        this.name = "WeightError";
        this.code = code;
    }
}
