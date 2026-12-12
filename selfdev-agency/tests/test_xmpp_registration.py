"""An agent registers on the chat server without its password in a URL."""

from __future__ import annotations

from urllib.parse import parse_qs

import httpx
import pytest

import xmpp_agent


@pytest.mark.asyncio
async def test_register_user_sends_the_password_in_a_post_body(monkeypatch):
    seen = []

    def handler(request: httpx.Request) -> httpx.Response:
        seen.append(request)
        return httpx.Response(200, text="Registration successfull")

    real = httpx.AsyncClient
    monkeypatch.setattr(
        xmpp_agent.httpx, "AsyncClient",
        lambda *args, **kwargs: real(transport=httpx.MockTransport(handler)),
    )
    agent = object.__new__(xmpp_agent.XmppAgent)
    agent.credentials = {}  # slixmpp keeps the password there
    agent.user, agent.password, agent.host = "negotiator1", "s3cret pw&=", "x.example"

    assert await agent.register_user() is True

    request = seen[0]
    assert request.method == "POST"
    assert request.url.path.endswith("/register-agent")
    assert "s3cret" not in str(request.url) and request.url.query == b""
    assert request.headers["content-type"] == "application/x-www-form-urlencoded"
    assert parse_qs(request.content.decode()) == {
        "user": ["negotiator1"], "password": ["s3cret pw&="], "host": ["x.example"],
    }


@pytest.mark.asyncio
async def test_a_refused_registration_is_reported(monkeypatch):
    real = httpx.AsyncClient
    monkeypatch.setattr(
        xmpp_agent.httpx, "AsyncClient",
        lambda *args, **kwargs: real(transport=httpx.MockTransport(
            lambda request: httpx.Response(500, text="Registration failed")
        )),
    )
    agent = object.__new__(xmpp_agent.XmppAgent)
    agent.credentials = {}  # slixmpp keeps the password there
    agent.user, agent.password, agent.host = "negotiator1", "pw", "x.example"

    assert await agent.register_user() is False


@pytest.mark.asyncio
async def test_the_commanders_echo_of_the_password_is_not_logged(monkeypatch, caplog):
    # A commander older than selfdev-prosody b356ef06 echoes its command line,
    # password included, in the response the agent logs.
    body = ("Registration failed\nCommand: prosodyctl register negotiator1 x.example s3cret\n\n"
            "Command output:\nUser exists")
    real = httpx.AsyncClient
    monkeypatch.setattr(
        xmpp_agent.httpx, "AsyncClient",
        lambda *args, **kwargs: real(transport=httpx.MockTransport(
            lambda request: httpx.Response(500, text=body)
        )),
    )
    agent = object.__new__(xmpp_agent.XmppAgent)
    agent.credentials = {}
    agent.user, agent.password, agent.host = "negotiator1", "s3cret", "x.example"

    with caplog.at_level("DEBUG"):
        await agent.register_user()

    assert "s3cret" not in caplog.text
    assert "User exists" in caplog.text
