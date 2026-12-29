import os
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from typing import Optional

import httpx


class NotificationClient:
    def __init__(
        self,
        smtp_host: Optional[str] = None,
        smtp_port: Optional[int] = None,
        smtp_user: Optional[str] = None,
        smtp_password: Optional[str] = None,
        from_email: Optional[str] = None,
        sms_api_url: Optional[str] = None,
        sms_api_key: Optional[str] = None,
    ):
        self.smtp_host = smtp_host or os.environ.get("SMTP_HOST", "")
        self.smtp_port = int(smtp_port or os.environ.get("SMTP_PORT", "587"))
        self.smtp_user = smtp_user or os.environ.get("SMTP_USER", "")
        self.smtp_password = smtp_password or os.environ.get("SMTP_PASSWORD", "")
        self.from_email = from_email or os.environ.get("FROM_EMAIL", self.smtp_user)
        self.sms_api_url = sms_api_url or os.environ.get("SMS_API_URL", "")
        self.sms_api_key = sms_api_key or os.environ.get("SMS_API_KEY", "")

    def send_email(
        self,
        to_email: str,
        subject: str,
        body_text: str,
        body_html: Optional[str] = None,
    ) -> bool:
        if not self.smtp_host or not self.from_email:
            raise RuntimeError("SMTP is not configured")
        msg = MIMEMultipart("alternative")
        msg["Subject"] = subject
        msg["From"] = self.from_email
        msg["To"] = to_email
        msg.attach(MIMEText(body_text, "plain"))
        if body_html:
            msg.attach(MIMEText(body_html, "html"))
        with smtplib.SMTP(self.smtp_host, self.smtp_port, timeout=30) as server:
            server.starttls()
            if self.smtp_user and self.smtp_password:
                server.login(self.smtp_user, self.smtp_password)
            server.sendmail(self.from_email, [to_email], msg.as_string())
        return True

    def send_sms(self, phone_number: str, message: str) -> bool:
        if not self.sms_api_url or not self.sms_api_key:
            raise RuntimeError("SMS provider is not configured")
        headers = {
            "Authorization": f"Bearer {self.sms_api_key}",
            "Content-Type": "application/json",
        }
        payload = {"to": phone_number, "message": message}
        with httpx.Client(timeout=30.0) as client:
            response = client.post(self.sms_api_url, headers=headers, json=payload)
            response.raise_for_status()
        return True

    def send_digest(
        self,
        to_email: str,
        digest_text: str,
        phone_number: Optional[str] = None,
    ) -> dict:
        result = {"email": False, "sms": False}
        try:
            self.send_email(
                to_email=to_email,
                subject="Your JobRadar Digest",
                body_text=digest_text,
                body_html=f"<pre>{digest_text}</pre>",
            )
            result["email"] = True
        except Exception:
            result["email"] = False
        if phone_number:
            try:
                self.send_sms(phone_number, digest_text[:300])
                result["sms"] = True
            except Exception:
                result["sms"] = False
        return result