#!/bin/bash

# Parameters go in a POST form body so passwords stay out of URLs and the
# access log. The routes take POST only: a GET with the password in its query
# string is refused (405) instead of being logged. The echoed command masks
# the password, since callers log the response. A command to test commander's /register-user:
#   curl -i -X POST --data-urlencode user=user1 --data-urlencode host=localhost \
#     --data-urlencode password=12 http://selfdev-prosody.dev.local:8387/register-user

# shell2http -host 0.0.0.0 -port 8387 -form /register 'prosodyctl register $v_user $v_host $v_password'

# shell2http -export-all-vars -host 0.0.0.0 -port 8387 -form -cgi /register 'out=$(prosodyctl register $v_user $v_host $v_password 2>&1) ; [ $? -eq 0 ] && echo "Status: 200\n\nRegistration successfull" || echo "Status: 500\n\nRegistration failed"; echo "Command: prosodyctl register $v_user $v_host $v_password 2>&1\n"; echo "Command output:\n$out";'

shell2http -export-all-vars -host 0.0.0.0 -port 8387 -form -cgi \
    POST:/register-user 'out=$(prosodyctl register "$v_user" "$v_host" "$v_password" 2>&1) ; [ $? -eq 0 ] && echo "Status: 200\n\nRegistration successfull" || echo "Status: 500\n\nRegistration failed"; echo "Command: prosodyctl register $v_user $v_host ***\n"; echo "Command output:\n$out";' \
    POST:/register-agent 'out=$(prosodyctl shell "host:activate('\''$v_host'\'')" ; prosodyctl shell "user:create('\''$v_user@$v_host'\'', '\''$v_password'\'', '\'''\'')" 2>&1) ; [ $? -eq 0 ] && echo "Status: 200\n\nRegistration successfull" || echo "Status: 500\n\nRegistration failed"; echo "Command: user:create $v_user@$v_host ***\n"; echo "Command output:\n$out";' \
    POST:/unregister-agent 'out=$(prosodyctl deluser "$v_jid" 2>&1) ; [ $? -eq 0 ] && echo "Status: 200\n\nUnregistration successfull" || echo "Status: 500\n\nUnregistration failed"; echo "Command: prosodyctl deluser $v_jid 2>&1\n"; echo "Command output:\n$out";'

