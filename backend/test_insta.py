import instaloader  
L = instaloader.Instaloader()  
try:  
    profile = instaloader.Profile.from_username(L.context, 'leomessi')  
    print(profile.profile_pic_url)  
except Exception as e:  
    print('Error:', e)  
