FROM php:8.3-apache
COPY . /var/www/html/
RUN mkdir -p /var/www/html/data && chown -R www-data:www-data /var/www/html/data
EXPOSE 80
RUN printf "upload_max_filesize=20M\npost_max_size=60M\nmax_file_uploads=100\nmemory_limit=256M\nmax_execution_time=300\n" > /usr/local/etc/php/conf.d/uploads.ini
