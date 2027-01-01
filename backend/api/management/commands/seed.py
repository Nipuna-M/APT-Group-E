from django.core.management.base import BaseCommand

from api.models import MenuItem

ITEMS = [
    ("Rice and Curry", "meals", 250),
    ("Fried Rice", "meals", 400),
    ("Fish Bun", "snacks", 80),
    ("Plain Tea", "beverages", 40),
    ("Watalappan", "desserts", 120),
]


class Command(BaseCommand):
    help = "Add sample menu items"

    def handle(self, *args, **options):
        for name, category, price in ITEMS:
            MenuItem.objects.get_or_create(
                name=name, defaults={"category": category, "price": price})
        self.stdout.write("Sample menu items added.")