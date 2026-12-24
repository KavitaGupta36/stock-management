from fastapi import FastAPI, Request, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from mockdata import products, users
from dtos import ProductDTO, UserRegisterDTO, UserLoginDTO

app = FastAPI()

# Enable CORS for frontend integration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def home():
    return {"Hello": "World"}

@app.get("/contact")
def contact():
    return "you can connect us any time."

# Authentication Routes
@app.post("/register")
def register_user(body: UserRegisterDTO):
    for user in users:
        if user["email"].lower() == body.email.lower():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="User with this email already exists!"
            )
    
    new_user = {
        "id": len(users) + 1,
        "full_name": body.full_name,
        "email": body.email,
        "password": body.password
    }
    users.append(new_user)
    
    user_profile = {
        "id": new_user["id"],
        "full_name": new_user["full_name"],
        "email": new_user["email"],
        "token": f"mock-token-{new_user['id']}"
    }
    return {"message": "Registration successful!", "user": user_profile}

@app.post("/login")
def login_user(body: UserLoginDTO):
    for user in users:
        if user["email"].lower() == body.email.lower() and user["password"] == body.password:
            user_profile = {
                "id": user["id"],
                "full_name": user["full_name"],
                "email": user["email"],
                "token": f"mock-token-{user['id']}"
            }
            return {"message": "Login successful!", "user": user_profile}
            
    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid email or password!"
    )

@app.get("/users")
def get_users():
    return [{"id": u["id"], "full_name": u["full_name"], "email": u["email"]} for u in users]

# Product Routes
@app.get("/products")
def get_product():
    return products

## Path Param
@app.get("/product/{product_id}")
def get_filter_products(product_id:int):
    for product in products:
        if product.get("id") == product_id:
           return product
    return {"message": "Product not found for this Id!"}

## Query Param
@app.get("/greet")
def greet_user(request: Request):
    query_param = dict(request.query_params)
    return {"greet": f"Hello {query_param.get('name')}, How are you? is your age {query_param.get('age')}?"}

@app.post("/create_product")
def create_product(body: ProductDTO):
    new_product = body.model_dump() ## convert object into dictionary
    products.append(new_product)
    return {"message": "Product Created Successfully!", "data": products}

@app.put("/update_product/{product_id}")
def update_product(body:ProductDTO, product_id:int):
    for index, product in enumerate(products):
        if product.get("id") == product_id:
            products[index] = body.model_dump()
            return {"message": "Product updated successfully!", "product": body}

    return {"message": "Product not found for this Id!"}

@app.delete("/delete_product")
def delete_product(product_id: int):
    for index, product in enumerate(products):
        if product.get("id") == product_id:
            deleted_product = products.pop(index)
            return {"message": "Product deleted successfully!", "product": deleted_product}
            
    return {"message": "Product not found for this Id!"}