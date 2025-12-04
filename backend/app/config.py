from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    SECRET_KEY: str = "your-super-secret-key-change-this-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 600
    DATABASE_URL: str = "sqlite:///./sql_app_v7.db"

    class Config:
        env_file = ".env"

settings = Settings()
