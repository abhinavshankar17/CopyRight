from duckduckgo_search import DDGS  
with DDGS() as ddgs:  
    res = list(ddgs.images('leomessi instagram post', max_results=2))  
    print([r['image'] for r in res])  
