# Frontend served by the backend

The React app is built into the Docker image and served by Spring Boot from the same URL as the API. There is no separate frontend host.

With one user, a single deploy matters more than scaling the two parts independently. Sharing a URL also removes the need for CORS in production. The cost is that the first page load after an idle period waits for the JVM to start. The service worker avoids that wait on later visits.
