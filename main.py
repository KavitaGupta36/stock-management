
from fastapi import (
    FastAPI, Request, HTTPException, status, Depends
)
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from pwdlib import PasswordHash

from database import Base, engine, get_db
from models import User, Product
from dtos import ProductDTO, UserRegisterDTO, UserLoginDTO

app = FastAPI()

password_hash = PasswordHash.recommended()

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://stock-management-ygs8.vercel.app"
    ],
    allow_origin_regex=r"https://stock-management-.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Initialize database tables and initial products
@app.on_event("startup")
def initialize_database():
    Base.metadata.create_all(bind=engine)

    db = SessionLocalForSeed()
    try:
        if db.query(Product).count() == 0:
            db.add_all([
                Product(
                    id=1,
                    title="iPhone",
                    price=1000,
                    count=10
                ),
                Product(
                    id=2,
                    title="Macbook",
                    price=100000,
                    count=13
                )
            ])
            db.commit()
    finally:
        db.close()


# Database session for initial product seeding
from database import SessionLocal as SessionLocalForSeed


def product_to_dict(product):
    return {
        "id": product.id,
        "title": product.title,
        "price": product.price,
        "count": product.count
    }


@app.get("/")
def home():
    return {"Hello": "World"}


@app.get("/contact")
def contact():
    return "you can connect us any time."


# -------------------------
# Authentication Routes
# -------------------------

@app.post("/register")
def register_user(
    body: UserRegisterDTO,
    db: Session = Depends(get_db)
):
    email = body.email.strip().lower()

    existing_user = db.query(User).filter(
        User.email == email
    ).first()

    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User with this email already exists!"
        )

    new_user = User(
        full_name=body.full_name.strip(),
        email=email,
        hashed_password=password_hash.hash(body.password)
    )

    db.add(new_user)

    try:
        db.commit()
        db.refresh(new_user)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=400,
            detail="User with this email already exists!"
        )

    user_profile = {
        "id": new_user.id,
        "full_name": new_user.full_name,
        "email": new_user.email,
        "token": f"mock-token-{new_user.id}"
    }

    return {
        "message": "Registration successful!",
        "user": user_profile
    }


@app.post("/login")
def login_user(
    body: UserLoginDTO,
    db: Session = Depends(get_db)
):
    email = body.email.strip().lower()

    user = db.query(User).filter(
        User.email == email
    ).first()

    if not user or not password_hash.verify(
        body.password,
        user.hashed_password
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password!"
        )

    user_profile = {
        "id": user.id,
        "full_name": user.full_name,
        "email": user.email,
        "token": f"mock-token-{user.id}"
    }

    return {
        "message": "Login successful!",
        "user": user_profile
    }


@app.get("/users")
def get_users(db: Session = Depends(get_db)):
    users = db.query(User).all()

    return [
        {
            "id": user.id,
            "full_name": user.full_name,
            "email": user.email
        }
        for user in users
    ]


# -------------------------
# Product Routes
# -------------------------

@app.get("/products")
def get_products(db: Session = Depends(get_db)):
    products = db.query(Product).all()
    return [product_to_dict(p) for p in products]


@app.get("/product/{product_id}")
def get_filter_products(
    product_id: int,
    db: Session = Depends(get_db)
):
    product = db.query(Product).filter(
        Product.id == product_id
    ).first()

    if not product:
        return {"message": "Product not found for this Id!"}

    return product_to_dict(product)


@app.get("/greet")
def greet_user(request: Request):
    query_param = dict(request.query_params)

    return {
        "greet": f"Hello {query_param.get('name')}, "
                 f"How are you? is your age {query_param.get('age')}?"
    }


@app.post("/create_product")
def create_product(
    body: ProductDTO,
    db: Session = Depends(get_db)
):
    new_product = Product(**body.model_dump())

    db.add(new_product)

    try:
        db.commit()
        db.refresh(new_product)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=400,
            detail="Product with this Id already exists!"
        )

    return {
        "message": "Product Created Successfully!",
        "data": [product_to_dict(p) for p in db.query(Product).all()]
    }


@app.put("/update_product/{product_id}")
def update_product(
    body: ProductDTO,
    product_id: int,
    db: Session = Depends(get_db)
):
    product = db.query(Product).filter(
        Product.id == product_id
    ).first()

    if not product:
        return {"message": "Product not found for this Id!"}

    product.title = body.title
    product.price = body.price
    product.count = body.count

    db.commit()
    db.refresh(product)

    return {
        "message": "Product updated successfully!",
        "product": product_to_dict(product)
    }


@app.delete("/delete_product")
def delete_product(
    product_id: int,
    db: Session = Depends(get_db)
):
    product = db.query(Product).filter(
        Product.id == product_id
    ).first()

    if not product:
        return {"message": "Product not found for this Id!"}

    deleted_product = product_to_dict(product)

    db.delete(product)
    db.commit()

    return {
        "message": "Product deleted successfully!",
        "product": deleted_product
    }