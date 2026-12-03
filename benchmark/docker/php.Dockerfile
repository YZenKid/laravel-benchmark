# Laravel on PHP 8.5 CLI server, 8 workers. Built from repos/laravel (vendor/ already installed).
FROM php:8.5-cli

WORKDIR /app
COPY . /app

ENV PHP_CLI_SERVER_WORKERS=8
EXPOSE 8080
CMD ["php", "-S", "0.0.0.0:8080", "-t", "public", "public/index.php"]
