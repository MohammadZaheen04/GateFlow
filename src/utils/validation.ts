const allowedOrigins = new Set([
    "https://jsonplaceholder.typicode.com",
    "https://dummyjson.com"
]);

export function getDestinationError(url: string): string | undefined {
    let parsedUrl: URL;
    try {
        parsedUrl = new URL(url);
    } catch {
        return "Invalid URL";
    }

    if (
        parsedUrl.protocol !== "https:" ||
        !allowedOrigins.has(parsedUrl.origin) ||
        parsedUrl.username ||
        parsedUrl.password
    ) {
        return "Upstream destination not allowed";
    }
}
