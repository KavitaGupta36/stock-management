from pydantic import BaseModel

class ProductDTO(BaseModel):
    id: int
    title: str
    price: int = 0
    count: int = 0

class UserRegisterDTO(BaseModel):
    full_name: str
    email: str
    password: str

class UserLoginDTO(BaseModel):
    email: str
    password: str