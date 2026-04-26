import requests  
urls=[" "https://images.unsplash.com/photo-1518609878373-06d740f60d8b, https://images.unsplash.com/photo-1508098682722-e99c43a406b2]  
for u in urls: print(u, requests.get(u).status_code)  
