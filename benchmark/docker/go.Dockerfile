# Laravel Go (go.laravel.com) built from repos/go with the Go 1.27 toolchain.
FROM golang:1.27

WORKDIR /app
COPY . /app
RUN GOTOOLCHAIN=local go build -o /app/laravel-go-app .

EXPOSE 8080
CMD ["/app/laravel-go-app", "serve", "--host", "0.0.0.0", "--port", "8080"]
