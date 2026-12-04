FROM php:8.3-apache
RUN docker-php-ext-install pdo_sqlite && a2enmod rewrite
COPY . /var/www/html/
RUN mkdir -p /var/www/html/data && chown -R www-data:www-data /var/www/html/data
ENV APACHE_RUN_USER=www-data
EXPOSE 80
