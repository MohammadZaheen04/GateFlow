import Fastify from "fastify";
import { routes } from "./registry";

const app = Fastify({
    logger: true
});

const allowedOrigins = new Set([
    "https://jsonplaceholder.typicode.com",
    "https://dummyjson.com"
]);

function getDestinationError(url: string): string | undefined {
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


app.get<{ Params: { endpoint: string } }>(
    "/proxy/:endpoint",
    async (request, reply) => {

        const { endpoint } = request.params;

        const url = Object.hasOwn(routes, endpoint)
            ? routes[endpoint]
            : undefined;

        if (!url) {
            return reply.code(404).send({
                error: "Route not found",
                message: "This route is not registered in GateFlow"
            });
        }

        try {
            const response = await fetch(url, {
    redirect: "error",
    signal: AbortSignal.timeout(5000)
});

            const data = await response.json();

            return reply.code(response.status).send(data);

        } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") {
        return reply.code(504).send({
            error: "Gateway Timeout",
            message: "Upstream server took too long to respond"
        });
    }

    return reply.code(502).send({
        error: "Bad Gateway",
        message: "Upstream server unavailable"
    });
}
    }
);



app.post<{ Body: { endpoint: string; url: string } }>(
    "/routes",
    async (request, reply) => {
    
    const { endpoint, url } = request.body ?? {};
        if (
    typeof endpoint !== "string" ||
    typeof url !== "string" ||
    !/^[a-zA-Z0-9_-]+$/.test(endpoint) ||
endpoint === "__proto__" ||
    !url.trim()
           ) 
{
    return reply.code(400).send({
        error: "Endpoint and URL are required"
    });
}

if (Object.hasOwn(routes, endpoint)) {
    return reply.code(409).send({
        error: "Route already exists"
    });
}
        const destinationError = getDestinationError(url);
        if (destinationError) {
            return reply.code(400).send({ error: destinationError });
        }

    routes[endpoint] = url;

        return reply.code(201).send({
            message: "Route registered successfully",
            endpoint,
            url
        });
    }
);

app.get("/routes", async (request, reply) => {

    const result = Object.entries(routes).map(([endpoint, url]) => {
        return {
            endpoint,
            url
        };
    });

    return result;
});

app.delete<{ Params: { endpoint: string } }>(
    "/routes/:endpoint",
    async (request, reply) => {

        const { endpoint } = request.params;

        if (!Object.hasOwn(routes, endpoint)) {
            return reply.code(404).send({
                error: "Route not found"
            });
        }

     delete routes[endpoint];

        return reply.code(200).send({
            message: "Route deleted successfully",
            endpoint
        });
    }
);

app.put<{
    Params: { endpoint: string };
    Body: { url: string };
}>(
    "/routes/:endpoint",
    async (request, reply) => {

        const { endpoint } = request.params;
        const { url } = request.body ?? {};

        if (!Object.hasOwn(routes, endpoint)) {
            return reply.code(404).send({
                error: "Route not found"
            });
        }

        if (typeof url !== "string" || !url.trim()) {
            return reply.code(400).send({
                error: "URL is required"
            });
        }

        const destinationError = getDestinationError(url);
        if (destinationError) {
            return reply.code(400).send({ error: destinationError });
        }

        routes[endpoint] = url;

        return reply.code(200).send({
            message: "Route updated successfully",
            endpoint,
            url
        });
    }
);

app.listen({ port: 3000 }, (err, address) => {
    if (err) {
        console.error(err);
        process.exit(1);
    }

    console.log(`Server running at ${address}`);
});
