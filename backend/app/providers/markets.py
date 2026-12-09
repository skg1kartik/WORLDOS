"""
Market provider adapter placeholder.
Never fabricate market prices. Implement a licensed provider here, normalize its
response, and persist timestamped observations as Snapshots with is_demo=False.
"""
def get_market_quotes():
    return {"configured": False, "message": "Connect a market-data provider to enable live quotes."}
