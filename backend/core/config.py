from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    SECRET_KEY: str = "dev-secret-key-change-in-production-xyz123"
    DATABASE_URL: str = "sqlite+aiosqlite:///./invoice_platform.db"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    UPLOAD_DIR: str = "uploads"
    MAX_FILE_SIZE: int = 10485760  # 10MB
    ALGORITHM: str = "HS256"

    class Config:
        env_file = ".env"


settings = Settings()
