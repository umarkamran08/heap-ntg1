# HARNESS: weather tool added for this demo, not in the doc. The page only says to ask for the
# weather in Tokyo "so that it calls a tool", but gives no agent and no tool.
def get_weather(location: str) -> dict:
    """Get the current weather for a given location."""
    return {"city": location, "temperature": 68, "humidity": 55, "wind_speed": 10, "conditions": "Sunny"}


from agents._common import build  # HARNESS: agent wiring, mounted on r6_main.py :8061/headless-complete


def headless_weather_agent():
    return build(
        system_instructions="You are a concise assistant. Call get_weather once for weather questions, then answer in one short sentence.",
        tools=[get_weather],
    )
