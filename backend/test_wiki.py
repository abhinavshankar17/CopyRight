import requests  
res=requests.get('https://en.wikipedia.org/w/api.php?action=query&titles=Lionel_Messi&prop=pageimages&format=json&pithumbsize=400')  
print(res.json())  
