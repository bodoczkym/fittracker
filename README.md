# FitTracker

A single-user bodybuilding workout tracker. Spring Boot 4 (Java 21) REST API with an installable React frontend.

See `CONTEXT.md` for the domain model and `docs/adr/` for architecture decisions.

## Authentication

The API is gated by HTTP Basic auth for a single operator (ADR-0001). Credentials
come from environment variables, BCrypt-encoded at startup:

| Variable       | Description            | Dev default |
|----------------|------------------------|-------------|
| `APP_USERNAME` | Basic-auth username    | `admin`     |
| `APP_PASSWORD` | Basic-auth password    | `admin`     |

The dev defaults exist only so the app starts without configuration on the local
H2 profile. On the `docker` profile both variables are required and startup fails without them.

All `/api/**` endpoints require authentication. On the default dev profile the
Swagger UI (`/swagger-ui.html`, `/v3/api-docs`) and H2 console (`/h2-console`) are
open for convenience; on the `docker` (Postgres) profile they require auth too.

## Running

```bash
# Dev — in-memory H2, default admin/admin credentials
./mvnw spring-boot:run

# With explicit credentials
APP_USERNAME=me APP_PASSWORD=s3cret ./mvnw spring-boot:run

# Docker/Postgres profile
APP_USERNAME=me APP_PASSWORD=s3cret \
  ./mvnw spring-boot:run -Dspring-boot.run.profiles=docker
```

The API listens on `http://localhost:8080`. Example authenticated request:

```bash
curl -u admin:admin http://localhost:8080/api/v1/cycles
```

## Frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` with the backend running. The dev server forwards `/api` to port 8080.
In production the Docker image serves the built frontend from the same URL as the API (ADR-0005).

## Tests

```bash
./mvnw test
cd frontend && npm test
```

## Deployment (Fly.io)

The app runs as a container on [Fly.io](https://fly.io) and stores its data in a
[Fly Postgres](https://docs.fly.io/unmanaged-postgres) database in the same region. Liquibase
creates the schema on first start.

### Environment variables

| Variable                     | Description                                                  |
|------------------------------|--------------------------------------------------------------|
| `SPRING_PROFILES_ACTIVE`     | Must be `docker` (already set in `fly.toml`)                 |
| `SPRING_DATASOURCE_URL`      | `jdbc:postgresql://<db-app>.flycast/<db>?sslmode=disable`    |
| `SPRING_DATASOURCE_USERNAME` | Postgres user                                                |
| `SPRING_DATASOURCE_PASSWORD` | Postgres password                                            |
| `APP_USERNAME`               | Login username                                               |
| `APP_PASSWORD`               | Login password                                               |

### First deploy

1. Pick a Fly app name and region and set them as `app` and `primary_region` in `fly.toml`.
2. Create the app and a database in the same region:

```bash
fly auth login
fly apps create <app>
fly postgres create --name <db-app> --region <region>
fly postgres attach <db-app> -a <app>
```

3. `attach` prints a `DATABASE_URL`. Use its user, password and database name below. Keep `secrets set` on one line with quoted values.

```bash
fly secrets set SPRING_DATASOURCE_URL='jdbc:postgresql://<db-app>.flycast/<db>?sslmode=disable' SPRING_DATASOURCE_USERNAME='<user>' SPRING_DATASOURCE_PASSWORD='<password>' APP_USERNAME='<you>' APP_PASSWORD='<strong-password>'
fly deploy --ha=false
```

`--ha=false` keeps it to one machine, which keeps usage within the free monthly allowance.

### Automatic deploys

Every push to `develop` runs the tests and then deploys. This needs a `FLY_API_TOKEN` repository secret:

```bash
fly tokens create deploy
gh secret set FLY_API_TOKEN
```

Without the secret the deploy step is skipped.

### Verify

```bash
curl -i https://<app>.fly.dev/actuator/health
curl -u '<you>:<password>' https://<app>.fly.dev/api/v1/cycles
```

### Run the container locally

```bash
docker build -t fittracker .
docker run --rm -p 8080:8080   -e SPRING_PROFILES_ACTIVE=docker   -e SPRING_DATASOURCE_URL=jdbc:postgresql://host.docker.internal:5432/fittracker   -e APP_USERNAME=me -e APP_PASSWORD=s3cret   fittracker
```
