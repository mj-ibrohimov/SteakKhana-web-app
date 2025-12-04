from fastapi import HTTPException

def success_response(data, message="Success"):
    return {
        "status": "success",
        "message": message,
        "data": data
    }

def error_response(status_code, message):
    raise HTTPException(status_code=status_code, detail=message)

