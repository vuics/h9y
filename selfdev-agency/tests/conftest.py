import os
import sys

# The agency imports its modules by bare name from src/ (as it runs there).
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "src"))
