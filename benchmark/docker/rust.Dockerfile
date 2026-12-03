# Laravel Rust (laravel-rust) built in release mode from repos/rust with the Rust 1.100 toolchain.
FROM rust:1.100

WORKDIR /app
COPY . /app
RUN cargo build --release --locked

EXPOSE 8080
CMD ["/app/target/release/laravel-rust-skeleton", "serve", "--host", "0.0.0.0", "--port", "8080"]
